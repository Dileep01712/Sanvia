export const dynamic = 'force-dynamic';

import {
  fetchCharts,
  fetchNewDrops,
  fetchIndieWave,
  fetchSocialTrends,
  fetchAlbums,
  fetchTopArtists,
} from "@/lib/songTypes";
import HomeView from "./components/Home/HomeView";

export default async function App() {
  const newDops = await fetchNewDrops();
  const charts = await fetchCharts();
  const indieWave = await fetchIndieWave();
  const socialTrends = await fetchSocialTrends();
  const albums = await fetchAlbums();
  const topArtists = (await fetchTopArtists()).sort(
    (a, b) => Number(b.follower_count) - Number(a.follower_count)
  );

  return (
    <HomeView
      newDops={newDops}
      charts={charts}
      indieWave={indieWave}
      socialTrends={socialTrends}
      albums={albums}
      topArtists={topArtists}
    />
  );
}