/** What the hologram walls show while an object is highlighted. */
export type LinkPreview = {
  /** Short lines under the page name on the left wall */
  lines: ReadonlyArray<string>;
  /** A small image of the page, pixelated on the right wall */
  thumbnailUrl: string;
};

/** A page or site that an object in the diorama opens. */
export type DioramaLink = {
  id: string;
  label: string;
  href: string;
  opensInNewTab: boolean;
  /** The glb nodes that make up the object, highlighted and clicked together */
  nodeNames: ReadonlyArray<string>;
  preview: LinkPreview;
};

const thumbnailUrlFor = (id: string) => `/images/thumbnails/${id}.png`;

/** The clickable objects, in the order the text links list them. */
export const DIORAMA_LINKS: ReadonlyArray<DioramaLink> = [
  {
    id: "about",
    label: "About me",
    href: "/about",
    opensInNewTab: false,
    nodeNames: ["desk_me"],
    preview: {
      lines: ["Johnson Mwakazi", "Software engineer in Nairobi", "6 years building"],
      thumbnailUrl: thumbnailUrlFor("about"),
    },
  },
  {
    id: "works",
    label: "Works",
    href: "/works",
    opensInNewTab: false,
    nodeNames: ["laptop_notebook"],
    preview: {
      lines: ["PesaRecon", "Seloops", "Lingua"],
      thumbnailUrl: thumbnailUrlFor("works"),
    },
  },
  {
    id: "uses",
    label: "Uses",
    href: "/uses",
    opensInNewTab: false,
    nodeNames: ["backpack"],
    preview: {
      lines: ["My tools and AI agent setup"],
      thumbnailUrl: thumbnailUrlFor("uses"),
    },
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/mwakazi-dev",
    opensInNewTab: true,
    nodeNames: ["lantern", "lantern_glass"],
    preview: {
      lines: ["Code and projects", "github.com/mwakazi-dev"],
      thumbnailUrl: thumbnailUrlFor("github"),
    },
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/johnson-mwakazi/",
    opensInNewTab: true,
    nodeNames: ["phone_stand"],
    preview: {
      lines: ["Work history", "in/johnson-mwakazi"],
      thumbnailUrl: thumbnailUrlFor("linkedin"),
    },
  },
  {
    id: "contact",
    label: "Contact",
    href: "/contact",
    opensInNewTab: false,
    nodeNames: ["mailbox"],
    preview: {
      lines: ["Open to full-time and contract roles", "Remote or on-site/hybrid in Nairobi"],
      thumbnailUrl: thumbnailUrlFor("contact"),
    },
  },
];

const linksByNodeName = new Map(
  DIORAMA_LINKS.flatMap((link) => link.nodeNames.map((nodeName) => [nodeName, link] as const)),
);

/** The link that a glb node belongs to, or `undefined` when the node is not clickable. */
export function findLinkForNodeName(nodeName: string): DioramaLink | undefined {
  return linksByNodeName.get(nodeName);
}

/** The link with the given id, or `undefined` for an unknown id. */
export function findLinkById(id: string): DioramaLink | undefined {
  return DIORAMA_LINKS.find((link) => link.id === id);
}
