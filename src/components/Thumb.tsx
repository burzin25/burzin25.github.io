import { thumbs, type ThumbKey } from "./thumbs";

export default function Thumb({ kind }: { kind: ThumbKey }) {
  return (
    <div className="thumb" aria-hidden="true">
      {thumbs[kind]}
    </div>
  );
}
