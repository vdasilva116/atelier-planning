import { describe, expect, it } from "vitest";
import { readDetails, readSearch, tmdbRequest } from "./tmdb";
import { nextRating, progressText, screenInput, starText } from "./validation";

const chihiro = {
  id: 129,
  media_type: "movie",
  title: "Le Voyage de Chihiro",
  release_date: "2001-07-20",
  overview: "Chihiro, 10 ans…",
  poster_path: "/12TAqK0AUgdcYE9ZYZ9r7ASbH5Q.jpg",
};

describe("TMDB", () => {
  it("demande en français, avec la clé courte ou le jeton", () => {
    const short = tmdbRequest("/search/multi", { query: "été & co" }, "a".repeat(32));
    expect(short.url.searchParams.get("language")).toBe("fr-FR");
    expect(short.url.searchParams.get("query")).toBe("été & co");
    expect(short.url.searchParams.get("api_key")).toBe("a".repeat(32));
    const long = tmdbRequest("/movie/1", {}, "e".repeat(200));
    expect(long.url.href).not.toContain("eeee");
    expect(long.headers?.Authorization).toBe(`Bearer ${"e".repeat(200)}`);
  });
  it("lit films, séries et œuvres d'une personne, sans doublon", () => {
    const found = readSearch({
      results: [
        { id: 608, media_type: "person", name: "Hayao Miyazaki", known_for: [chihiro] },
        chihiro,
        { id: 71446, media_type: "tv", name: "La casa de papel", first_air_date: "2017-05-02" },
        { id: 1, media_type: "movie", title: "", poster_path: null },
        { id: 2, media_type: "collection", name: "Saga" },
      ],
    });
    expect(found.map((f) => [f.kind, f.title, f.year])).toEqual([
      ["movie", "Le Voyage de Chihiro", 2001],
      ["tv", "La casa de papel", 2017],
    ]);
  });
  it("accepte une fiche presque vide", () => {
    const [f] = readSearch({
      results: [{ id: 3, media_type: "movie", title: "X", release_date: "", poster_path: "//h" }],
    });
    expect(f).toMatchObject({ year: null, posterPath: null, overview: null });
  });
  it("trouve la réalisation et la création", () => {
    const crew = [
      { name: "Hayao Miyazaki", job: "Director" },
      { name: "Joe Hisaishi", job: "Composer" },
    ];
    expect(readDetails("movie", { ...chihiro, runtime: 125, credits: { crew } })).toMatchObject({
      maker: "Hayao Miyazaki",
      minutes: 125,
    });
    const tv = { id: 1, name: "S", created_by: [{ name: "A" }, { name: "B" }] };
    expect(readDetails("tv", { ...tv, number_of_seasons: 3 })).toMatchObject({
      maker: "A, B",
      seasons: 3,
    });
  });
});

describe("notes", () => {
  it("passe par l'étoile entière, la demie, puis rien", () => {
    expect(nextRating(null, 4)).toBe(8);
    expect(nextRating(8, 4)).toBe(7);
    expect(nextRating(7, 4)).toBeNull();
    expect(nextRating(8, 2)).toBe(4);
    expect(starText(7)).toBe("★★★½");
    expect(starText(1)).toBe("½");
  });
});

describe("screenInput", () => {
  const base = {
    kind: "tv",
    tmdbId: null,
    title: "Dark",
    year: "2017",
    posterPath: null,
    season: "2",
    episode: "4",
    rating: 9,
    liked: true,
    watchedOn: "2027-01-02",
  };
  it("ne garde que ce qui correspond à l'état", () => {
    const watching = screenInput.parse({ ...base, status: "watching" });
    expect(watching).toMatchObject({ season: 2, rating: null, liked: false, watchedOn: null });
    expect(progressText(watching)).toBe("S2 É4");
    expect(screenInput.parse({ ...base, status: "watched" })).toMatchObject({
      season: null,
      rating: 9,
      year: 2017,
    });
  });
  it("refuse un film « en cours » et une affiche venue d'ailleurs", () => {
    expect(screenInput.safeParse({ ...base, kind: "movie", status: "watching" }).success).toBe(
      false,
    );
    const posterPath = "/../../x.jpg";
    expect(screenInput.safeParse({ ...base, status: "watched", posterPath }).success).toBe(false);
  });
});
