import type { ComponentProps } from "react";
import { Input } from "@/components/ui/controls";

const onlyDigits = (value: string) => value.replace(/[^0-9]/g, "");
const format = (digits: string) => [digits.slice(0, 3), digits.slice(3, 10), digits.slice(10)]
  .filter(Boolean).join("-");

export function CedulaInput({ value, onChange, ...props }: Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string;
  onChange(value: string): void;
}) {
  return <Input {...props} type="text" inputMode="numeric" autoComplete="off" value={value}
    onChange={({ currentTarget: input, nativeEvent }) => {
      const raw = input.value;
      const caret = input.selectionStart ?? raw.length;
      const previous = onlyDigits(value);
      let digits = onlyDigits(raw);
      let beforeCaret = onlyDigits(raw.slice(0, caret)).length;
      const inputType = (nativeEvent as InputEvent).inputType;
      // Deleting a separator should remove the digit in the direction of the edit.
      if (digits === previous && raw.length === value.length - 1 && value[caret] === "-") {
        const removed = inputType === "deleteContentForward" ? beforeCaret : beforeCaret - 1;
        digits = digits.slice(0, removed) + digits.slice(removed + 1);
        beforeCaret = removed;
      }
      if (digits.length > 11) {
        beforeCaret = Math.max(0, beforeCaret - (digits.length - 11));
        digits = previous.length === 11 ? previous : digits.slice(0, 11);
      }
      const next = format(digits);
      let position = 0;
      while (position < next.length && beforeCaret > 0) {
        if (next[position] !== "-") beforeCaret--;
        position++;
      }
      input.value = next;
      input.setSelectionRange(position, position);
      onChange(next);
    }} />;
}
