import type { SupabaseClient } from "@supabase/supabase-js";
import {
  byName,
  cleanActivity,
  cleanArtist,
  cleanBike,
  cleanCar,
  cleanDinnerVoteDraft,
  cleanMessage,
  cleanProfile,
  cleanSleeping,
  countReactions,
  DataError,
  moved,
  sortSleeping,
  type Activity,
  type ActivityDraft,
  type BikeDraft,
  type CarDraft,
  type DataErrorCode,
  type DataSource,
  type DrinkLevel,
  type Place,
  type Profile,
  type Sleeper,
  type SleepingDraft,
  type Subscribe,
} from "../types";
import { sortActivities } from "@/lib/schedule";
import { createGames } from "./games";
import { createSiteMap } from "./site-map";

type AnnouncementRow = {
  id: string;
  message: string;
  pinned: boolean;
  created_at: string;
  announcement_reactions: { emoji: string; guest_id: string }[];
};
type ProfileRow = {
  name: string;
  diets: string[];
  beer_level: DrinkLevel;
  wine_level: DrinkLevel;
  spirits_level: DrinkLevel;
  snores: boolean;
  attendance: { moment: string }[];
};
type SeatsRow = { seats: number; car_passengers: { guest_id: string }[] };
type PersonRow = { id: string; name: string };
type CarRow = {
  id: string;
  seats: number;
  address: string;
  lat: number | null;
  lng: number | null;
  departs_at: string;
  note: string | null;
  stops: Place[];
  driver: PersonRow;
  car_passengers: { guests: PersonRow }[];
};
type BikeRow = {
  id: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  departs_at: string | null;
  bike_model: string | null;
  note: string | null;
  rider: PersonRow;
};
type SleepingRow = SleepingDraft & {
  id: string;
  host: PersonRow;
  sleeping_guests: { guests: Sleeper }[];
};
type ArtistRow = {
  id: string;
  name: string | null;
  alias: string | null;
  style: string | null;
  photo_path: string | null;
  revealed: boolean;
};

/** The columns of ProfileRow */
const PROFILE = "name, diets, beer_level, wine_level, spirits_level, snores, attendance(moment)";

const readProfile = (row: ProfileRow): Profile => ({
  name: row.name,
  diets: row.diets,
  beer: row.beer_level,
  wine: row.wine_level,
  spirits: row.spirits_level,
  snores: row.snores,
  moments: row.attendance.map((a) => a.moment),
});

const DUPLICATE = "23505";
const NOT_ALLOWED = "42501";
const CHECK_FAILED = "23514";
const LINKED_ROW = "23503";
const RAISED = "P0001";

// Messages raised by the triggers in the migration
const RULES: Record<string, DataErrorCode> = {
  car_full: "car_full",
  too_many_passengers: "too_many_passengers",
  driver_cannot_join: "not_allowed",
  place_full: "place_full",
  too_many_guests: "too_many_guests",
};

function toDataError(error: { code?: string; message: string }): DataError {
  if (error.code === NOT_ALLOWED) return new DataError("not_allowed", error.message);
  if (error.code === CHECK_FAILED) return new DataError("invalid", error.message);
  if (error.code === LINKED_ROW) {
    // The same code covers a link to a row that is gone, and deleting a row
    // that others still need. Only the second message starts this way.
    const inUse = error.message.startsWith("update or delete");
    return new DataError(inUse ? "in_use" : "not_found", error.message);
  }
  if (error.code === RAISED) return new DataError(RULES[error.message] ?? "failed", error.message);
  return new DataError("failed", error.message);
}

// https://supabase.com/docs/guides/auth/debugging/error-codes
const ACCOUNT_ERRORS: Record<string, DataErrorCode> = {
  invalid_credentials: "bad_login",
  user_already_exists: "email_taken",
  email_exists: "email_taken",
  weak_password: "weak_password",
  same_password: "weak_password",
  email_not_confirmed: "not_confirmed",
  otp_expired: "expired_code",
  email_address_invalid: "invalid",
  // Supabase's own mail service only writes to the project's team
  email_address_not_authorized: "no_email",
  over_email_send_rate_limit: "too_many",
  over_request_rate_limit: "too_many",
};

function checkAccount(error: { code?: string; message: string } | null) {
  if (error) throw new DataError(ACCOUNT_ERRORS[error.code ?? ""] ?? "failed", error.message);
}

const cleanEmail = (email: string) => email.trim().toLowerCase();

/**
 * When a rule forbids a change, the database does not report an error: it
 * simply changes nothing. So changes ask for the rows they touched.
 */
function requireOneRow(rows: unknown[] | null) {
  if (!rows?.length) throw new DataError("not_allowed", "Nothing was changed");
}

/** Tables whose rows are changed by their id */
type RowTable =
  | "cars"
  | "bikes"
  | "sleeping_places"
  | "artists"
  | "schedule_items"
  | "teams"
  | "score_categories"
  | "score_entries"
  | "tournament_pairs"
  | "tournament_matches"
  | "map_pins"
  | "dinner_vote"
  | "dinner_option";

const carFields = ({ seats, from, stops, departsAt, note }: CarDraft) => ({
  seats,
  address: from.address,
  lat: from.lat,
  lng: from.lng,
  departs_at: departsAt,
  note: note || null,
  stops,
});

const activityFields = (draft: ActivityDraft) => {
  const { day, time, name } = cleanActivity(draft);
  return { day_index: day, time_label: time, activity: name };
};

const bikeFields = ({ from, departsAt, model, note }: BikeDraft) => ({
  address: from.address,
  lat: from.lat,
  lng: from.lng,
  departs_at: departsAt,
  bike_model: model || null,
  note: note || null,
});

export function createSupabaseSource(client: SupabaseClient): DataSource {
  async function myId(): Promise<string | null> {
    const { data } = await client.auth.getSession();
    return data.session?.user.id ?? null;
  }

  async function requireMe(): Promise<string> {
    const me = await myId();
    if (!me) throw new DataError("not_allowed");
    return me;
  }

  /** Tells a change that a rule forbids from one to a row that is gone. */
  async function requireChanged(
    rows: unknown[] | null,
    table: RowTable | "car_passengers" | "sleeping_guests",
    match: Record<string, string>
  ) {
    if (rows?.length) return;
    const { count, error } = await client
      .from(table)
      .select("*", { count: "exact", head: true })
      .match(match);
    if (error) throw toDataError(error);
    throw new DataError(count ? "not_allowed" : "not_found", "Nothing was changed");
  }

  async function updateRow(table: RowTable, id: string, fields: object) {
    const { data, error } = await client.from(table).update(fields).eq("id", id).select("id");
    if (error) throw toDataError(error);
    await requireChanged(data, table, { id });
  }
  async function removeRow(table: RowTable, id: string) {
    const { data, error } = await client.from(table).delete().eq("id", id).select("id");
    if (error) throw toDataError(error);
    await requireChanged(data, table, { id });
  }

  const photos = client.storage.from("photos");
  const photoUrl = (path: string) => photos.getPublicUrl(path).data.publicUrl;

  /** Saves a picture under a random name, because anyone with its address can open it. */
  async function uploadPhoto(photo: Blob, folder: "artists" | "site-map"): Promise<string> {
    const path = `${folder}/${crypto.randomUUID()}.${photo.type.split("/")[1]}`;
    const { error } = await photos.upload(path, photo, {
      contentType: photo.type,
      cacheControl: "31536000", // the file behind a name never changes
    });
    if (error) {
      const refused = "statusCode" in error && String(error.statusCode) === "403";
      throw new DataError(refused ? "not_allowed" : "failed", error.message);
    }
    return path;
  }
  /** A file left behind harms nobody, so this never stops what comes next. */
  async function deletePhoto(path: string | null | undefined) {
    if (!path) return;
    const { error } = await photos.remove([path]);
    if (error) console.warn(error);
  }
  async function photoOf(id: string): Promise<string | null> {
    const { data, error } = await client
      .from("artists")
      .select("photo_path")
      .eq("id", id)
      .maybeSingle<{ photo_path: string | null }>();
    if (error) throw toDataError(error);
    return data?.photo_path ?? null;
  }

  /** Everyone has one bed. The new one is taken first, so nobody can end up without. */
  async function leaveOtherBeds(me: string, placeId: string) {
    const { error } = await client
      .from("sleeping_guests")
      .delete()
      .eq("guest_id", me)
      .neq("place_id", placeId);
    if (error) throw toDataError(error);
  }

  const listenTo =
    (channel: string, tables: string[]): Subscribe =>
    (onChange) => {
      // One action can touch several rows, so wait for the burst to end.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const soon = () => {
        clearTimeout(timer);
        timer = setTimeout(onChange, 200);
      };
      // Two screens may listen at once, and channel names must be unique.
      const subscription = client.channel(`${channel}-${crypto.randomUUID()}`);
      for (const table of tables) {
        subscription.on("postgres_changes", { event: "*", schema: "public", table }, soon);
      }
      subscription.subscribe();
      return () => {
        clearTimeout(timer);
        void client.removeChannel(subscription);
      };
    };

  /** Where a new row goes to come last */
  async function nextOrder(table: string, column: string): Promise<number> {
    const { data, error } = await client
      .from(table)
      .select(column)
      .order(column, { ascending: false })
      .limit(1)
      .maybeSingle<Record<string, number>>();
    if (error) throw toDataError(error);
    return (data?.[column] ?? -1) + 1;
  }

  async function isVisible(feature: "planning" | "scores"): Promise<boolean> {
    const { data, error } = await client
      .from("visibility")
      .select("visible")
      .eq("feature", feature)
      .maybeSingle<{ visible: boolean }>();
    if (error) throw toDataError(error);
    return data?.visible ?? false;
  }
  async function setVisible(feature: "planning" | "scores", visible: boolean) {
    const { data, error } = await client
      .from("visibility")
      .update({ visible })
      .eq("feature", feature)
      .select("feature");
    if (error) throw toDataError(error);
    requireOneRow(data);
  }

  // Joining does not change the sign-in itself, so it is announced separately.
  const joinListeners = new Set<() => void>();

  return {
    ...createGames(client, {
      requireMe,
      updateRow,
      removeRow,
      nextOrder,
      isVisible,
      setVisible,
      listenTo,
      toDataError,
    }),
    ...createSiteMap(client, {
      updateRow,
      removeRow,
      uploadPhoto,
      deletePhoto,
      photoUrl,
      requireOneRow,
      listenTo,
      toDataError,
    }),

    account: {
      async signIn(email, password) {
        const { error } = await client.auth.signInWithPassword({
          email: cleanEmail(email),
          password,
        });
        checkAccount(error);
      },
      async signUp(email, password) {
        const { data, error } = await client.auth.signUp({ email: cleanEmail(email), password });
        checkAccount(error);
        if (data.session) return "signed-in";
        // For an address that already has an account, Supabase pretends that
        // all is well but returns a user without any way to sign in.
        if (data.user?.identities?.length === 0) throw new DataError("email_taken");
        return "check-email";
      },
      async signOut() {
        // On this device only: other phones stay signed in.
        const { error } = await client.auth.signOut({ scope: "local" });
        checkAccount(error);
      },
      async join(code, name) {
        const guestName = name.trim();
        if (!guestName) throw new DataError("invalid", "The name is empty");
        const { data: accepted, error } = await client.rpc("join_weekend", {
          invite_code: code,
          guest_name: guestName,
        });
        if (error) throw toDataError(error);
        if (!accepted) throw new DataError("wrong_code");
        joinListeners.forEach((listener) => listener());
      },
      async sendCode(email) {
        const { error } = await client.auth.signInWithOtp({
          email: cleanEmail(email),
          options: { shouldCreateUser: false },
        });
        checkAccount(error);
      },
      async verifyCode(email, code) {
        const { error } = await client.auth.verifyOtp({
          email: cleanEmail(email),
          token: code.trim(),
          type: "email",
        });
        checkAccount(error);
      },
      async setPassword(password) {
        const { error } = await client.auth.updateUser({ password });
        checkAccount(error);
      },
      onRecovery(onChange) {
        const { data } = client.auth.onAuthStateChange((event) => {
          if (event === "PASSWORD_RECOVERY") onChange();
        });
        return () => data.subscription.unsubscribe();
      },
    },

    session: {
      async get() {
        const id = await myId();
        if (!id) return { status: "signed-out" };
        const [guest, admin] = await Promise.all([
          client.from("guests").select("id, name").eq("id", id).maybeSingle(),
          client.from("admins").select("guest_id").eq("guest_id", id).maybeSingle(),
        ]);
        if (guest.error) throw toDataError(guest.error);
        if (admin.error) throw toDataError(admin.error);
        if (!guest.data) return { status: "not-joined" };
        return { status: "ready", guest: guest.data, isAdmin: admin.data !== null };
      },
      subscribe(onChange) {
        const { data } = client.auth.onAuthStateChange(() => {
          // Supabase calls must not start inside this callback.
          setTimeout(onChange, 0);
        });
        joinListeners.add(onChange);
        return () => {
          data.subscription.unsubscribe();
          joinListeners.delete(onChange);
        };
      },
    },

    profile: {
      async get() {
        const me = await myId();
        if (!me) throw new DataError("not_allowed");
        const { data, error } = await client
          .from("guests")
          .select(PROFILE)
          .eq("id", me)
          .maybeSingle<ProfileRow>();
        if (error) throw toDataError(error);
        if (!data) throw new DataError("not_allowed");
        return cleanProfile(readProfile(data));
      },

      // Several requests, each safe to repeat: if one fails, saving again
      // finishes the job.
      async save(profile) {
        const me = await myId();
        if (!me) throw new DataError("not_allowed");
        const { name, diets, beer, wine, spirits, snores, moments } = cleanProfile(profile);

        const { data, error } = await client
          .from("guests")
          .update({
            name,
            diets,
            beer_level: beer,
            wine_level: wine,
            spirits_level: spirits,
            snores,
          })
          .eq("id", me)
          .select("id");
        if (error) throw toDataError(error);
        requireOneRow(data);

        const saved = await client
          .from("attendance")
          .select("moment")
          .eq("guest_id", me)
          .returns<{ moment: string }[]>();
        if (saved.error) throw toDataError(saved.error);
        const before = saved.data.map((a) => a.moment);

        const added = moments.filter((m) => !before.includes(m));
        if (added.length > 0) {
          const { error } = await client
            .from("attendance")
            .insert(added.map((moment) => ({ guest_id: me, moment })));
          if (error && error.code !== DUPLICATE) throw toDataError(error);
        }
        const removed = before.filter((m) => !moments.includes(m));
        if (removed.length > 0) {
          const { error } = await client
            .from("attendance")
            .delete()
            .eq("guest_id", me)
            .in("moment", removed);
          if (error) throw toDataError(error);
        }
      },

      subscribe: listenTo("profile", ["guests", "attendance"]),
    },

    attendance: {
      async list() {
        const { data, error } = await client
          .from("guests")
          .select(`id, ${PROFILE}`)
          .returns<({ id: string } & ProfileRow)[]>();
        if (error) throw toDataError(error);
        return data
          .map((row) => ({ id: row.id, ...readProfile(row) }))
          .sort(byName);
      },
      subscribe: listenTo("attendance", ["guests", "attendance"]),
    },

    cars: {
      async list() {
        const { data, error } = await client
          .from("cars")
          .select(
            "id, seats, address, lat, lng, departs_at, note, stops, " +
              "driver:guests!driver_id(id, name), car_passengers(joined_at, guests(id, name))"
          )
          .order("departs_at")
          .order("joined_at", { referencedTable: "car_passengers" })
          .returns<CarRow[]>();
        if (error) throw toDataError(error);
        return data.map((row) => ({
          id: row.id,
          driver: row.driver,
          seats: row.seats,
          from: { address: row.address, lat: row.lat, lng: row.lng },
          stops: row.stops,
          departsAt: row.departs_at,
          note: row.note ?? "",
          passengers: row.car_passengers.map((p) => p.guests),
        }));
      },
      async add(draft) {
        const fields = carFields(cleanCar(draft));
        const { error } = await client
          .from("cars")
          .insert({ driver_id: await requireMe(), ...fields });
        if (error) throw toDataError(error);
      },
      update: async (id, draft) => updateRow("cars", id, carFields(cleanCar(draft))),
      remove: (id) => removeRow("cars", id),
      async join(id) {
        const { error } = await client
          .from("car_passengers")
          .insert({ car_id: id, guest_id: await requireMe() });
        // Already inside, from another tab or a double tap: nothing to do.
        if (error && error.code !== DUPLICATE) throw toDataError(error);
      },
      async leave(id, guestId) {
        const seat = { car_id: id, guest_id: guestId };
        const { data, error } = await client
          .from("car_passengers")
          .delete()
          .match(seat)
          .select("guest_id");
        if (error) throw toDataError(error);
        await requireChanged(data, "car_passengers", seat);
      },
      subscribe: listenTo("cars", ["cars", "car_passengers", "guests"]),
    },

    bikes: {
      async list() {
        const { data, error } = await client
          .from("bikes")
          .select("id, address, lat, lng, departs_at, bike_model, note, rider:guests(id, name)")
          .order("created_at")
          .returns<BikeRow[]>();
        if (error) throw toDataError(error);
        return data.map((row) => ({
          id: row.id,
          rider: row.rider,
          from: row.address ? { address: row.address, lat: row.lat, lng: row.lng } : null,
          departsAt: row.departs_at,
          model: row.bike_model ?? "",
          note: row.note ?? "",
        }));
      },
      async add(draft) {
        const fields = bikeFields(cleanBike(draft));
        const { error } = await client
          .from("bikes")
          .insert({ rider_id: await requireMe(), ...fields });
        if (error) throw toDataError(error);
      },
      update: async (id, draft) => updateRow("bikes", id, bikeFields(cleanBike(draft))),
      remove: (id) => removeRow("bikes", id),
      subscribe: listenTo("bikes", ["bikes", "guests"]),
    },

    sleeping: {
      async list() {
        const { data, error } = await client
          .from("sleeping_places")
          .select(
            "id, name, kind, capacity, host:guests!host_id(id, name), " +
              "sleeping_guests(guests(id, name, snores))"
          )
          .returns<SleepingRow[]>();
        if (error) throw toDataError(error);
        return sortSleeping(
          data.map(({ sleeping_guests, ...place }) => ({
            ...place,
            sleepers: sleeping_guests.map((s) => s.guests),
          }))
        );
      },
      async add(draft, hostSleepsHere) {
        const me = await requireMe();
        // The database puts the host in the place when they sleep there.
        const { data, error } = await client
          .from("sleeping_places")
          .insert({ host_id: me, host_sleeps_here: hostSleepsHere, ...cleanSleeping(draft) })
          .select("id")
          .single<{ id: string }>();
        if (error) throw toDataError(error);
        if (hostSleepsHere) await leaveOtherBeds(me, data.id);
      },
      update: async (id, draft) => updateRow("sleeping_places", id, cleanSleeping(draft)),
      remove: (id) => removeRow("sleeping_places", id),
      async join(id) {
        const me = await requireMe();
        const { error } = await client
          .from("sleeping_guests")
          .insert({ place_id: id, guest_id: me });
        if (error && error.code !== DUPLICATE) throw toDataError(error);
        await leaveOtherBeds(me, id);
      },
      async leave(id, guestId) {
        const bed = { place_id: id, guest_id: guestId };
        const { data, error } = await client
          .from("sleeping_guests")
          .delete()
          .match(bed)
          .select("guest_id");
        if (error) throw toDataError(error);
        await requireChanged(data, "sleeping_guests", bed);
      },
      subscribe: listenTo("sleeping", ["sleeping_places", "sleeping_guests", "guests"]),
    },

    lineup: {
      async list() {
        // This function leaves out the name and photo of hidden artists for guests.
        const { data, error } = await client.rpc("lineup").returns<ArtistRow[]>();
        if (error) throw toDataError(error);
        return (data as ArtistRow[]).map((row) => ({
          id: row.id,
          name: row.name ?? "",
          alias: row.alias ?? "",
          style: row.style ?? "",
          photo: row.photo_path && photoUrl(row.photo_path),
          revealed: row.revealed,
        }));
      },
      async add(draft) {
        const { photo, ...fields } = cleanArtist(draft);
        const display_order = await nextOrder("artists", "display_order");
        const photo_path = photo ? await uploadPhoto(photo, "artists") : null;
        const { error } = await client
          .from("artists")
          .insert({ ...fields, photo_path, display_order });
        if (error) {
          await deletePhoto(photo_path);
          throw toDataError(error);
        }
      },
      async update(id, draft) {
        const { photo, ...fields } = cleanArtist(draft);
        if (photo === undefined) return updateRow("artists", id, fields);

        const before = await photoOf(id);
        const photo_path = photo && (await uploadPhoto(photo, "artists"));
        try {
          await updateRow("artists", id, { ...fields, photo_path });
        } catch (error) {
          await deletePhoto(photo_path);
          throw error;
        }
        await deletePhoto(before);
      },
      setRevealed: (id, revealed) => updateRow("artists", id, { revealed }),
      async move(id, by) {
        const { data, error } = await client
          .from("artists")
          .select("id, display_order")
          .order("display_order")
          .order("id")
          .returns<{ id: string; display_order: number }[]>();
        if (error) throw toDataError(error);
        for (const [order, artist] of (moved(data, id, by) ?? []).entries()) {
          if (artist.display_order !== order) {
            await updateRow("artists", artist.id, { display_order: order });
          }
        }
      },
      async remove(id) {
        const photo = await photoOf(id);
        await removeRow("artists", id);
        await deletePhoto(photo);
      },
      // The database does not announce changes to artists, so that a hidden one
      // cannot leak that way. Screens load the line-up again when people return.
      subscribe: () => () => {},
    },

    planning: {
      async get() {
        const [visible, items] = await Promise.all([
          isVisible("planning"),
          client
            .from("schedule_items")
            .select("id, day:day_index, time:time_label, name:activity")
            .returns<Activity[]>(),
        ]);
        if (items.error) throw toDataError(items.error);
        return { visible, activities: sortActivities(items.data) };
      },
      setVisible: (visible) => setVisible("planning", visible),
      async add(draft) {
        const { error } = await client.from("schedule_items").insert(activityFields(draft));
        if (error) throw toDataError(error);
      },
      update: async (id, draft) => updateRow("schedule_items", id, activityFields(draft)),
      remove: (id) => removeRow("schedule_items", id),
      subscribe: listenTo("planning", ["visibility"]),
    },

    dinnerVote: {
      async get() {
        const me = await myId();
        const { data, error } = await client
          .from("dinner_vote")
          .select(
            "id, question, dinner_option(id, label, position), " +
              "dinner_ballot(option_id, guest_id)"
          )
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle<{
            id: string;
            question: string;
            dinner_option: { id: string; label: string; position: number }[];
            dinner_ballot: { option_id: string; guest_id: string }[];
          }>();
        if (error) throw toDataError(error);
        if (!data) return null;
        const options = [...data.dinner_option].sort((a, b) => a.position - b.position);
        return {
          id: data.id,
          question: data.question,
          options: options.map((o) => ({
            id: o.id,
            label: o.label,
            position: o.position,
            count: data.dinner_ballot.filter((b) => b.option_id === o.id).length,
          })),
          myVote: data.dinner_ballot.find((b) => b.guest_id === me)?.option_id ?? null,
        };
      },

      async create(draft) {
        const { question, options } = cleanDinnerVoteDraft(draft);
        // Delete any existing vote first (only one vote at a time).
        await client.from("dinner_vote").delete().neq("id", "00000000-0000-0000-0000-000000000000");
        const { data, error } = await client
          .from("dinner_vote")
          .insert({ question })
          .select("id")
          .single<{ id: string }>();
        if (error) throw toDataError(error);
        const { error: optError } = await client.from("dinner_option").insert(
          options.map((label, i) => ({ vote_id: data.id, label, position: i }))
        );
        if (optError) {
          await client.from("dinner_vote").delete().eq("id", data.id);
          throw toDataError(optError);
        }
      },

      async remove() {
        const { data, error } = await client
          .from("dinner_vote")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000")
          .select("id");
        if (error) throw toDataError(error);
        requireOneRow(data);
      },

      async vote(optionId) {
        const me = await requireMe();
        // Look up the vote_id for the option so we can upsert the ballot.
        const { data: opt, error: optErr } = await client
          .from("dinner_option")
          .select("vote_id")
          .eq("id", optionId)
          .maybeSingle<{ vote_id: string }>();
        if (optErr) throw toDataError(optErr);
        if (!opt) throw new DataError("not_found");
        const ballot = { vote_id: opt.vote_id, guest_id: me, option_id: optionId };
        const { error } = await client
          .from("dinner_ballot")
          .upsert(ballot, { onConflict: "vote_id,guest_id" });
        if (error) throw toDataError(error);
      },

      subscribe: listenTo("dinner_vote", ["dinner_vote", "dinner_option", "dinner_ballot"]),
    },

    news: {
      async list() {
        const [me, { data, error }] = await Promise.all([
          myId(),
          client
            .from("announcements")
            .select("id, message, pinned, created_at, announcement_reactions(emoji, guest_id)")
            .order("pinned", { ascending: false })
            .order("created_at", { ascending: false })
            .returns<AnnouncementRow[]>(),
        ]);
        if (error) throw toDataError(error);
        return data.map((row) => ({
          id: row.id,
          message: row.message,
          pinned: row.pinned,
          createdAt: row.created_at,
          reactions: countReactions(
            row.announcement_reactions.map((r) => ({ emoji: r.emoji, guestId: r.guest_id })),
            me
          ),
        }));
      },

      async counts() {
        const [guests, cars] = await Promise.all([
          client.from("guests").select("id", { count: "exact", head: true }),
          client.from("cars").select("seats, car_passengers(guest_id)").returns<SeatsRow[]>(),
        ]);
        if (guests.error) throw toDataError(guests.error);
        if (cars.error) throw toDataError(cars.error);
        return {
          guests: guests.count ?? 0,
          cars: cars.data.length,
          freeSeats: cars.data.reduce(
            (sum, car) => sum + Math.max(0, car.seats - car.car_passengers.length),
            0
          ),
        };
      },

      async create(draft) {
        const { error } = await client
          .from("announcements")
          .insert({ message: cleanMessage(draft.message), pinned: draft.pinned });
        if (error) throw toDataError(error);
      },

      async update(id, fields) {
        const change: { message?: string; pinned?: boolean } = {};
        if (fields.message !== undefined) change.message = cleanMessage(fields.message);
        if (fields.pinned !== undefined) change.pinned = fields.pinned;
        const { data, error } = await client
          .from("announcements")
          .update(change)
          .eq("id", id)
          .select("id");
        if (error) throw toDataError(error);
        requireOneRow(data);
      },

      async remove(id) {
        const { data, error } = await client
          .from("announcements")
          .delete()
          .eq("id", id)
          .select("id");
        if (error) throw toDataError(error);
        requireOneRow(data);
      },

      async react(id, emoji, on) {
        const me = await myId();
        if (!me) throw new DataError("not_allowed");
        const row = { announcement_id: id, guest_id: me, emoji };
        const { error } = on
          ? await client.from("announcement_reactions").insert(row)
          : await client.from("announcement_reactions").delete().match(row);
        // Already there, from another tab or a double tap: nothing to do.
        if (error && error.code !== DUPLICATE) throw toDataError(error);
      },

      subscribe: listenTo("news", [
        "announcements",
        "announcement_reactions",
        "guests",
        "cars",
        "car_passengers",
      ]),
    },

    admin: {
      async wipeGuests() {
        const me = await requireMe();
        const { error } = await client.from("guests").delete().neq("id", me);
        if (error) throw toDataError(error);
      },
    },
  };
}
