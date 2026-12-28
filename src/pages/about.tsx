import { ExternalLink } from "../components/external-link";
import { PageHeading, SectionHeading } from "../components/page-heading";
import { PageMeta } from "../components/page-meta";
import { TEXT_LINK_CLASS_NAME, TextLink } from "../components/text-link";

const BIO: ReadonlyArray<{ id: string; when: string; what: string }> = [
  { id: "intern", when: "2020", what: "Frontend Intern at Mjengo Smart" },
  {
    id: "pbp",
    when: "2021",
    what: "Frontend Developer at Powered by People, remote with a Canada-based team",
  },
  {
    id: "senior-frontend",
    when: "2023",
    what: "Promoted to Senior Frontend Developer. Figma UI/UX certificate",
  },
  {
    id: "cio",
    when: "2024",
    what: "Full Stack Engineer at CIO Africa by dx5. GitLab CI/CD & DevOps certificate",
  },
  {
    id: "lemonade",
    when: "2025 to 2026",
    what: "Senior Software Engineer, Payments, at Lemonade Payments",
  },
];

const LOVES: ReadonlyArray<string> = [
  "Playing video games",
  "Travelling",
  "Going to concerts/events",
  "Reading books",
  "Attending tech events",
  "Visiting the orphanage",
];

const PROFILES: ReadonlyArray<{ service: string; handle: string; href: string }> = [
  {
    service: "GitHub",
    handle: "https://github.com/mwakazi-dev",
    href: "https://github.com/mwakazi-dev",
  },
  {
    service: "LinkedIn",
    handle: "https://www.linkedin.com/in/johnson-mwakazi/",
    href: "https://www.linkedin.com/in/johnson-mwakazi/",
  },
  {
    service: "Email",
    handle: "johnsonmwakazi08@gmail.com",
    href: "mailto:johnsonmwakazi08@gmail.com",
  },
];

const Profile = () => (
  <section className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center">
    <div className="flex-1">
      <p className="mb-3 text-stone-300">
        {"Hello, I'm a software engineer based in Nairobi, Kenya!"}
      </p>
      <PageHeading>Johnson Mwakazi</PageHeading>
      <p className="mt-2 text-stone-300">
        Senior Software Engineer ( Web / Mobile / AI Agent Workflows )
      </p>
    </div>
    <img
      src="/images/avatar.webp"
      alt="Johnson Mwakazi"
      width={120}
      height={120}
      className="size-28 rounded-full border-4 border-night-sky object-cover sm:size-32"
    />
  </section>
);

const Work = () => (
  <section>
    <SectionHeading>Work</SectionHeading>
    <p className="leading-relaxed text-stone-200">
      {
        "I build web and mobile products with React, Next.js, React Native and Node.js. I've spent 6 years shipping them, from payment flows in East Africa to a wholesale marketplace with a Canada-based team. Most recently, at Lemonade Payments, I owned transfer, paybill/till, cross-border and request-money flows in an app with KES 200M+ in volume across 6 African markets, and led a team of 2 developers. I orchestrate AI agents to build software, and review what they produce before it ships."
      }
    </p>
    <p className="mt-4">
      <TextLink href="/works">My portfolio →</TextLink>
    </p>
  </section>
);

const Bio = () => (
  <section>
    <SectionHeading>Bio</SectionHeading>
    <dl className="space-y-2 leading-relaxed">
      {BIO.map((entry) => (
        <div key={entry.id} className="sm:flex sm:gap-4">
          <dt className="shrink-0 font-bold text-stone-50 sm:w-36">{entry.when}</dt>
          <dd className="text-stone-200">{entry.what}</dd>
        </div>
      ))}
    </dl>
  </section>
);

const Loves = () => (
  <section>
    <SectionHeading>I ♥</SectionHeading>
    <ul className="list-disc space-y-1 pl-5 leading-relaxed text-stone-200">
      {LOVES.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  </section>
);

const OnTheWeb = () => (
  <section>
    <SectionHeading>On the web</SectionHeading>
    <ul className="mb-6 space-y-1">
      {PROFILES.map((profile) => (
        <li key={profile.href}>
          <span className="inline-block w-28 font-pixel text-base text-stone-400">
            {profile.service}
          </span>
          {profile.href.startsWith("mailto:") ? (
            <a href={profile.href} className={TEXT_LINK_CLASS_NAME}>
              {profile.handle}
            </a>
          ) : (
            <ExternalLink href={profile.href} className={TEXT_LINK_CLASS_NAME}>
              {profile.handle}
            </ExternalLink>
          )}
        </li>
      ))}
    </ul>
  </section>
);

export default async function AboutPage() {
  return (
    <>
      <PageMeta
        title="About Johnson Mwakazi"
        description="Hello, I'm a software engineer based in Nairobi, Kenya!"
      />
      <Profile />
      <Work />
      <Bio />
      <Loves />
      <OnTheWeb />
    </>
  );
}

export const getConfig = async () => {
  return {
    render: "static",
  } as const;
};
