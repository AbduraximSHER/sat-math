/** Interface text in the chosen language: English only while the EN button is on; UZ and UZ+EN show Uzbek. */
export function T({ uz, en }: { uz: React.ReactNode; en: React.ReactNode }) {
  return (
    <>
      <span lang="uz" className="ui-uz">
        {uz}
      </span>
      <span lang="en" className="ui-en">
        {en}
      </span>
    </>
  );
}
