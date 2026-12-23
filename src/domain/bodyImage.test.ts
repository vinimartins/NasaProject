import {
  CURATED_PLANET_IMAGES,
  curatedPlanetImage,
  imagedAsteroidName,
  pickAssetRendition,
  pickNasaImage,
  uniqueCredit,
} from "./bodyImage";

const item = (title: string, extra: object = {}) => ({
  data: [{ title, center: "JPL", nasa_id: "PIA00001", ...extra }],
  links: [{ href: "https://images-assets.nasa.gov/image/x/x~thumb.jpg" }],
});

describe("imagem realista do corpo (URLs diretas verificadas)", () => {
  it("planetas: URL direta ~large/~orig, nunca thumb/medium nem busca", () => {
    const names = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
    for (const name of names) {
      const c = CURATED_PLANET_IMAGES[name];
      expect(c.src).toMatch(/^https:\/\/images-assets\.nasa\.gov\/image\/.+~(large|orig)\.jpg$/);
      expect(c.src).not.toMatch(/thumb|medium|small/);
      expect(c.width).toBeGreaterThanOrEqual(504);
      expect(curatedPlanetImage(name)?.credit).not.toMatch(/NASA \/ JPL \/ NASA/);
    }
    // Regressões da validação visual: foguete, Kepler e thumb P&B.
    expect(CURATED_PLANET_IMAGES.Jupiter.nasaId).toBe("PIA04866");
    expect(CURATED_PLANET_IMAGES.Earth.mission).toBe("DSCOVR/EPIC");
    expect(CURATED_PLANET_IMAGES.Neptune.src).toContain("PIA01492~large");
    expect(CURATED_PLANET_IMAGES.Neptune.width).toBe(1920);
  });

  it("rendição do /asset: large ou orig, nunca preview", () => {
    expect(pickAssetRendition([
      "http://images-assets.nasa.gov/image/x/x~thumb.jpg",
      "http://images-assets.nasa.gov/image/x/x~medium.jpg",
      "http://images-assets.nasa.gov/image/x/x~large.jpg",
    ])).toBe("https://images-assets.nasa.gov/image/x/x~large.jpg");
    expect(pickAssetRendition(["https://x/y~thumb.jpg"])).toBeNull();
  });

  it("asteroide visitado: rejeita ilustração, foguete e © de terceiros", () => {
    const payload = {
      collection: {
        items: [
          item("Bennu artist illustration"),
          item("Bennu launch vehicle"),
          item("Bennu", { description: "© Some Observatory" }),
          item("Bennu spacecraft close-up"),
        ],
      },
    };
    expect(pickNasaImage(payload, "Bennu")?.title).toContain("spacecraft");
    expect(pickNasaImage({ collection: { items: [item("Ryugu")] } }, "Bennu")).toBeNull();
    expect(pickNasaImage(null, "Bennu")).toBeNull();
  });

  it("crédito único, sem duplicar NASA/centro", () => {
    expect(uniqueCredit(["NASA", "JPL", "NASA/JPL-Caltech", "JPL"])).toBe("NASA / JPL / JPL-Caltech");
  });

  it("só asteroide visitado/fotografado tem foto; comum é ilustrativo", () => {
    expect(imagedAsteroidName("101955 Bennu (1999 RQ36)")).toBe("Bennu");
    expect(imagedAsteroidName("(2018 YA3)")).toBeNull();
  });
});
