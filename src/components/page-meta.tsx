const SITE_NAME = "Johnson Mwakazi";
const SHARED_SOCIAL_IMAGE = "/images/diorama-card.jpg";

/** A page's title in the browser tab and in shares: "Works - Johnson Mwakazi". */
export function pageTitle(pageName: string): string {
  return `${pageName} - ${SITE_NAME}`;
}

type PageMetaProps = {
  /** The whole title; see {@link pageTitle} */
  title: string;
  description: string;
  /** A path under `public/`, shared as the page's preview image; the diorama card by default */
  socialImage?: string;
};

/** The page's title, description and social-preview tags; React hoists them into `<head>`. */
export const PageMeta = ({
  title,
  description,
  socialImage = SHARED_SOCIAL_IMAGE,
}: PageMetaProps) => {
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={socialImage} />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
};
