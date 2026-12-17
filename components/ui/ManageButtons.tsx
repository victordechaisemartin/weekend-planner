export type Manage = { edit: string; remove: string; onEdit: () => void; onRemove: () => void };

const button = "h-9 w-9 rounded-full bg-charcoal/10 text-sm transition-colors hover:bg-charcoal/15";

/** Edit and delete, for the owner of a card and for admins */
export default function ManageButtons({ edit, remove, onEdit, onRemove }: Manage) {
  return (
    <div className="flex shrink-0 gap-1.5">
      <button type="button" aria-label={edit} onClick={onEdit} className={button}>
        ✏️
      </button>
      <button type="button" aria-label={remove} onClick={onRemove} className={button}>
        🗑️
      </button>
    </div>
  );
}
