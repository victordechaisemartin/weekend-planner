import { PencilIcon, BinIcon } from "./icons";

export type Manage = { edit: string; remove: string; onEdit: () => void; onRemove: () => void };

const button = "press h-9 w-9 rounded-full border-3 border-ink bg-white shadow-sticker flex items-center justify-center";

/** Edit and delete, for the owner of a card and for admins */
export default function ManageButtons({ edit, remove, onEdit, onRemove }: Manage) {
  return (
    <div className="flex shrink-0 gap-1.5">
      <button type="button" aria-label={edit} onClick={onEdit} className={button}>
        <PencilIcon size={16} />
      </button>
      <button type="button" aria-label={remove} onClick={onRemove} className={button}>
        <BinIcon size={16} />
      </button>
    </div>
  );
}
