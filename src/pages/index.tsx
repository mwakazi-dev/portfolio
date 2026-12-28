import { PageMeta } from "../components/page-meta";
import { DioramaTextLinks } from "../features/diorama/diorama-text-links";

export default async function HomePage() {
  return (
    <>
      <PageMeta
        title="Johnson Mwakazi"
        description="Senior software engineer in Nairobi building web and mobile products."
      />
      <DioramaTextLinks />
    </>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
