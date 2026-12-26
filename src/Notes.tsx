const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-drug underline underline-offset-2">{children}</a>
)

export function Notes() {
  return (
    <section aria-labelledby="notes" className="mt-14 border-t border-rule pt-8">
      <h2 id="notes" className="text-2xl sm:text-3xl">What the model does, and what it leaves out</h2>
      <div className="mt-5 grid gap-x-12 gap-y-6 leading-relaxed md:grid-cols-2">
        <div className="max-w-[62ch] space-y-3">
          <p>The plate follows a real experiment. In 2016, Baym and colleagues let <i>E. coli</i> spread over a 120 by 60 cm dish with tenfold dose steps. The bacteria reached 3,000 times the MIC of trimethoprim in 10 days, but could not adapt directly from zero to the highest dose. A single middle step helped, unless that step was too high.</p>
          <p>Here, each grid cell is a patch of agar. Patches at the edge try to colonise empty neighbours. Growth falls with dose along a pharmacodynamic curve that crosses zero exactly at the lineage's MIC. Rare mutations raise the MIC by a random factor, usually small, and most slow growth. Others repair growth.</p>
          <p>Large jumps are allowed. They are only rare. Nothing in the code forbids crossing straight to 3,000 times the MIC, and a few runs do.</p>
        </div>
        <div className="max-w-[62ch] space-y-3">
          <p>Mutation rate, jump size and growth costs are illustrative values, not measurements, and the MIC is capped at 20,000 times the starting value. That means steps do not convert to days. The drug does not diffuse or decay, nutrients are not tracked, and there is no gene transfer between cells.</p>
          <p>This is a teaching model of evolution in space. It cannot tell anyone how to take or prescribe antibiotics.</p>
          <h3 className="pt-1 font-bold">Sources</h3>
          <ul className="space-y-2">
            <li>Baym M. et al. (2016). Spatiotemporal microbial evolution on antibiotic landscapes. <i>Science</i> 353, 1147–1151. <A href="https://doi.org/10.1126/science.aag0822">doi.org/10.1126/science.aag0822</A></li>
            <li>Regoes R. R. et al. (2004). Pharmacodynamic functions: a multiparameter approach to the design of antibiotic treatment regimens. <i>Antimicrob. Agents Chemother.</i> 48, 3670–3676. <A href="https://pubmed.ncbi.nlm.nih.gov/15388418/">PubMed 15388418</A></li>
          </ul>
        </div>
      </div>
    </section>
  )
}
