import { Rules } from "@/features/admin/rules";

export default function Page(props: PageProps<"/admin/reglas">) {
  return <Rules search={props.searchParams} />;
}
