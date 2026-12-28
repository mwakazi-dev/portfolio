import { LinkCard } from "../../components/link-card";
import { PageHeading } from "../../components/page-heading";
import { PageMeta, pageTitle } from "../../components/page-meta";
import { WORKS } from "../../features/works/works";

export default async function WorksPage() {
  return (
    <>
      <PageMeta title={pageTitle("Works")} description="Products and apps I've built." />
      <PageHeading>Works</PageHeading>
      <p className="mt-4 leading-relaxed text-stone-200">{"Products and apps I've built."}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORKS.map((work) => (
          <LinkCard
            key={work.slug}
            href={`/works/${work.slug}`}
            title={work.cardTitle}
            image={work.thumbnail}
          >
            {work.summary}
          </LinkCard>
        ))}
      </div>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
