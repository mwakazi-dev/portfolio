import UsesContent from "../content/uses.mdx";
import { MDX_COMPONENTS } from "../components/mdx-components";
import { PageMeta, pageTitle } from "../components/page-meta";

export default async function UsesPage() {
  return (
    <>
      <PageMeta title={pageTitle("Uses")} description="My tools and AI agent setup" />
      <UsesContent components={MDX_COMPONENTS} />
    </>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
