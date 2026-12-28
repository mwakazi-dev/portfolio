type FooterProps = {
  copyrightYear: number;
};

/** The copyright line, bottom left, with the credit the fork's licence asks for. */
export const Footer = ({ copyrightYear }: FooterProps) => {
  return (
    <footer className="pointer-events-none fixed bottom-0 left-0 p-6 text-xs text-stone-300/60">
      <p>&copy; {copyrightYear} Johnson Mwakazi</p>
      <p className="mt-1">
        This website is built based on{" "}
        <a
          href="https://www.craftz.dog/"
          target="_blank"
          rel="noreferrer"
          className="pointer-events-auto underline decoration-stone-300/40 underline-offset-2 hover:text-stone-100"
        >
          Takuya Matsuyama&apos;s website
        </a>
        .
      </p>
    </footer>
  );
};
