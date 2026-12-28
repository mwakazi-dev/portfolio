import ContactContent from "../content/contact.mdx";
import { MDX_COMPONENTS } from "../components/mdx-components";
import { PageMeta, pageTitle } from "../components/page-meta";

export default async function ContactPage() {
  return (
    <>
      <PageMeta
        title={pageTitle("Contact")}
        description="Open to full-time and contract roles · Remote or on-site/hybrid in Nairobi"
      />
      <ContactContent components={MDX_COMPONENTS} />
    </>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
