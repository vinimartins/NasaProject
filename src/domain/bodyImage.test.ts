import { imagedAsteroidName, nasaImageSearchUrl, pickNasaImage } from "./bodyImage";

const item = (title: string, extra: object = {}, href = "https://images-assets.nasa.gov/image/x/x~medium.jpg") => ({
  data: [{ title, center: "JPL", nasa_id: "PIA00001", ...extra }],
  links: [{ href }],
});

describe("imagem realista do corpo (NASA Images, honesta)", () => {
  it("escolhe foto real do corpo com crédito e fonte", () => {
    const payload = { collection: { items: [item("Jupiter from Juno")] } };
    const img = pickNasaImage(payload, "Jupiter");
    expect(img?.src).toContain("images-assets.nasa.gov");
    expect(img?.credit).toBe("NASA / JPL");
    expect(img?.sourceUrl).toContain("images.nasa.gov/details/PIA00001");
  });

  it("descarta ilustração de artista, © de terceiros e outro corpo", () => {
    const payload = {
      collection: {
        items: [
          item("Jupiter artist concept"),
          item("Jupiter", { description: "© Some Observatory" }),
          item("Saturn rings"),
          item("Jupiter true color"),
        ],
      },
    };
    expect(pickNasaImage(payload, "Jupiter")?.title).toBe("Jupiter true color");
    expect(pickNasaImage({ collection: { items: [item("Saturn")] } }, "Jupiter")).toBeNull();
    expect(pickNasaImage(null, "Jupiter")).toBeNull();
  });

  it("só asteroide visitado/fotografado tem foto; comum é ilustrativo", () => {
    expect(imagedAsteroidName("101955 Bennu (1999 RQ36)")).toBe("Bennu");
    expect(imagedAsteroidName("(2018 YA3)")).toBeNull();
    expect(nasaImageSearchUrl("Mars", "planet")).toContain("images-api.nasa.gov/search");
  });
});
