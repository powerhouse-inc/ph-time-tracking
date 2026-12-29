import { colorFor } from "../lib/colors.js";
import { usePicture } from "../lib/use-profiles.js";

/** A person's picture at Renown; until it is there, their first letter on a colour of their own. */
export function Avatar({
  name,
  address,
  size = 28,
}: {
  name: string;
  address: string | null;
  size?: number;
}) {
  const url = usePicture(address);
  return (
    <span
      aria-hidden
      className="inline-flex flex-none items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: colorFor(name),
        fontSize: size * 0.42,
      }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full rounded-full object-cover"
        />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
