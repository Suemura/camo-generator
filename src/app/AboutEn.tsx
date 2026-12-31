// About page body (English). The top bar (back link + language toggle) lives in About.tsx.
import styles from "./About.module.scss";
import { CREDITS, LINKS } from "./about-links";

export function AboutEn() {
  return (
    <>
      <h1>About</h1>
      <p>
        Camo Generator is a tool that procedurally generates camouflage patterns entirely in your
        browser. A seed value reproduces the same pattern every time, and you can freely change the
        colors and size before exporting to PNG / JPG / WebP / SVG.
      </p>

      <h2 id="terms">Terms of use</h2>
      <p>
        Images you create are free for personal and commercial use, with no credit required. The
        exceptions are JGSDF Type 2, DPM, Desert DPM and TAZ 83: because of the licenses of the
        original photos, you must include a credit when you publish or distribute them. Choose the
        pattern and open Export to copy the credit.
      </p>
      <p>Third-party rights, such as trademarks, may still apply to pattern names and designs.</p>

      <h2>Trademarks</h2>
      <p>
        Names such as MARPAT and MultiCam are trademarks of their respective owners. Each preset in
        this tool borrows only the &ldquo;design language&rdquo; of the real pattern, which is why
        every preset is labeled <strong>-inspired</strong>; none is a reproduction of an official
        pattern. Use of the generated output is at your own responsibility.
      </p>

      <h2>Privacy</h2>
      <p>
        Generation, export, and palette extraction from images all run inside your browser. No
        images or settings are ever sent to a server. A share URL contains only the numeric values
        of the pattern, seed, colors, and size.
      </p>

      <h2>3D preview assets</h2>
      <p>
        The fabric texture maps and outdoor background photos used in the &ldquo;3D&rdquo; view mode
        are CC0 (public-domain equivalent). The models and studio lighting were made for this
        project.
      </p>
      <ul className={styles.credits}>
        <li>
          Fabric normal / roughness maps: <em>{CREDITS.fabric036Title}</em> —{" "}
          <a href={LINKS.ambientCgFabric036}>{CREDITS.ambientCg}</a> (CC0)
        </li>
        <li>
          Backgrounds (forest / desert / snow / sea):{" "}
          <a href={LINKS.polyHavenForest}>{CREDITS.forestTitle}</a> /{" "}
          <a href={LINKS.polyHavenDesert}>{CREDITS.desertTitle}</a> /{" "}
          <a href={LINKS.polyHavenSnow}>{CREDITS.snowTitle}</a> /{" "}
          <a href={LINKS.polyHavenSea}>{CREDITS.seaTitle}</a> by {CREDITS.forestAuthor} /{" "}
          {CREDITS.desertAuthor} / {CREDITS.snowAuthor} / {CREDITS.seaAuthor}, {CREDITS.polyHaven}{" "}
          (CC0)
        </li>
        <li>
          3D rendering by <a href={LINKS.threeJs}>{CREDITS.threeJs}</a> (MIT)
        </li>
      </ul>

      <h2>Algorithm sources</h2>
      <ul>
        <li>
          The M81 source map is indexed data derived from the US government pattern (public domain)
        </li>
        <li>
          The JGSDF Type 2 source map is indexed data derived from{" "}
          <a href={LINKS.wikimediaJgsdfType2}>{CREDITS.jgsdfType2FileTitle}</a> (photo by{" "}
          {CREDITS.jgsdfType2Photographer}, <a href={LINKS.ccBy30}>CC BY 3.0</a>)
        </li>
        <li>
          The DPM / Desert DPM source maps are indexed data derived from{" "}
          <a href={LINKS.wikimediaDpm}>{CREDITS.dpmFileTitle}</a> (photo by{" "}
          {CREDITS.dpmPhotographer}, UK MOD). <a href={LINKS.ogl10}>{CREDITS.oglNotice}</a>
        </li>
        <li>
          The TAZ 83 source map is indexed data stitched together from the fabric in{" "}
          <a href={LINKS.wikimediaTaz83}>{CREDITS.taz83FileTitle}</a> (photo by{" "}
          {CREDITS.taz83Photographer}, <a href={LINKS.ccBy20}>CC BY 2.0</a>)
        </li>
        <li>
          The ABU source map is indexed data derived from{" "}
          <a href={LINKS.wikimediaAbu}>{CREDITS.abuFileTitle}</a> (photo by{" "}
          {CREDITS.abuPhotographer}, public domain)
        </li>
        <li>
          The quilting method extends the idea of Efros &amp; Freeman (2001) Image Quilting to
          organically outlined patches
        </li>
        <li>
          Some of the exploratory implementations were informed by the algorithms in{" "}
          <a href={LINKS.camogen}>{CREDITS.camogen}</a> (MIT)
        </li>
      </ul>

      <h2>Color library sources</h2>
      <p>
        The sRGB values of standard colors such as FS 595 / RAL / BS 381C / RLM are based on
        conversions of the FED-STD-595C colorimetric data published by the GSA and on the published
        charts of each standard. Model paint numbers are listed for reference only. See{" "}
        <span>{CREDITS.paletteSourcesDoc}</span> in the repository for details.
      </p>

      <h2>Design</h2>
      <p>
        The typefaces are <a href={LINKS.murecho}>{CREDITS.murecho}</a> and{" "}
        <a href={LINKS.shippori}>{CREDITS.shippori}</a> (SIL OFL, self-hosted).
      </p>

      <h2>Source code</h2>
      <p>
        Available on <a href={LINKS.repository}>GitHub</a>.
      </p>
    </>
  );
}
