import type { MDXComponents } from "mdx/types";
import { PageHeading, SectionHeading } from "./page-heading";
import { TextLink } from "./text-link";

/** How Markdown from the content files looks inside the panel. */
export const MDX_COMPONENTS: MDXComponents = {
  h1: ({ children }) => <PageHeading>{children}</PageHeading>,
  h2: ({ children }) => <SectionHeading>{children}</SectionHeading>,
  p: ({ children }) => <p className="mb-4 leading-relaxed text-stone-200">{children}</p>,
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-1 pl-5 leading-relaxed text-stone-200">{children}</ul>
  ),
  li: ({ children }) => <li>{children}</li>,
  a: ({ href, children }) => <TextLink href={href ?? "/"}>{children}</TextLink>,
  strong: ({ children }) => <strong className="font-bold text-stone-50">{children}</strong>,
};
