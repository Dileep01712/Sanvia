import { useState, useEffect, useMemo, useRef } from "react";
import Section from "./sections/Section";
import SkeletonCard from "./ui/SkeletonCard";
import SongCard from "./ui/SongCard";
import ArtistCard from "./ui/ArtistCard";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Song, Artist } from "@/lib/songTypes";
import { fetchForYou } from "@/lib/songTypes";

const PLAYS_PER_REGENERATION = 6;

export default function HomeFeed() {
    const [isHydrated, setIsHydrated] = useState(false);
    const [sessionPlays, setSessionPlays] = useState(0);
    const [lastRegenerationPlay, setLastRegenerationPlay] = useState(0);
    const isFetchingForYouRef = useRef(false);

    const replay = usePlayerStore((state) => state.replay);
    const forYou = usePlayerStore((state) => state.forYou);
    const setForYou = usePlayerStore((state) => state.setForYou);
    const newDops = usePlayerStore((state) => state.newDops);
    const charts = usePlayerStore((state) => state.charts);
    const indieWave = usePlayerStore((state) => state.indieWave);
    const socialTrends = usePlayerStore((state) => state.socialTrends);
    const albums = usePlayerStore((state) => state.albums);
    const topArtists = usePlayerStore((state) => state.topArtists);
    const openModal = usePlayerStore((state) => state.openModal);
    const currentSong = usePlayerStore((state) => state.currentSong);

    useEffect(() => {
        usePlayerStore.persist.rehydrate()?.then(() => setIsHydrated(true));
    }, []);

    useEffect(() => {
        if (currentSong?.id) {
            setSessionPlays((prev) => prev + 1);
        }
    }, [currentSong?.id]);

    useEffect(() => {
        if (!isHydrated) return;
        if (isFetchingForYouRef.current) return;

        const shouldGenerate =
            forYou.length === 0 ||
            sessionPlays - lastRegenerationPlay >= PLAYS_PER_REGENERATION;

        if (!shouldGenerate) return;

        isFetchingForYouRef.current = true;
        const triggeredAt = sessionPlays;

        fetchForYou(replay)
            .then((songs) => {
                if (songs.length > 0) {
                    setForYou(songs);
                    setLastRegenerationPlay(triggeredAt);
                }
            })
            .finally(() => {
                isFetchingForYouRef.current = false;
            });
    }, [
        isHydrated,
        sessionPlays,
        lastRegenerationPlay,
        forYou.length,
        replay,
        setForYou,
    ]);

    const recentSongs = useMemo(() => {
        const allRecent = currentSong
            ? [...replay.map(h => h.song), currentSong]
            : replay.map(h => h.song);

        const uniqueRecent: Song[] = [];
        const seen = new Set();

        for (let i = allRecent.length - 1; i >= 0 && uniqueRecent.length < 12; i--) {
            const song = allRecent[i];

            if (song && song.type !== "album" && !seen.has(song.id)) {
                seen.add(song.id);

                let artistString = song.primaryArtists;
                if (!artistString && song.artists?.primary?.length) {
                    artistString = song.artists.primary.map((a: Artist) => a.name).join(", ");
                } else if (!artistString && song.artists?.all?.length) {
                    artistString = song.artists.all.map((a: Artist) => a.name).join(", ");
                }

                uniqueRecent.push({ ...song, primaryArtists: artistString || "Unknown Artist" });
            }
        }

        return uniqueRecent;
    }, [replay, currentSong]);

    const sections = useMemo(() => {
        const showHistory = !isHydrated || recentSongs.length > 0;
        const replayData = isHydrated ? recentSongs : [];

        const showDiscoverNext = true;
        const discoverData = isHydrated && forYou.length > 0 ? forYou : [];

        return [
            ...(showHistory ? [{ title: "Replay", data: replayData, type: "song" as const }] : []),
            ...(showDiscoverNext ? [{ title: "For You", data: discoverData, type: "song" as const }] : []),
            { title: "New Drops", data: newDops, type: "song" as const },
            { title: "Charts", data: charts, type: "song" as const },
            { title: "Indie Wave", data: indieWave, type: "song" as const },
            { title: "Social Trends", data: socialTrends || [], type: "song" as const },
            { title: "Albums", data: albums, type: "album" as const },
            { title: "Top Artists", data: topArtists, type: "artist" as const },
        ];
    }, [isHydrated, recentSongs, forYou, newDops, charts, indieWave, socialTrends, albums, topArtists]);

    return (
        <main className="flex-1 bg-zinc-900/70 text-white pt-6 md:p-6">
            {sections.map((section) => (
                <Section key={section.title} title={section.title}>
                    {section.data.length === 0
                        ? Array.from({ length: 12 }).map((_, index) => (
                            <SkeletonCard
                                key={index}
                                isArtist={section.type === "artist"}
                            />
                        ))
                        : section.data.map((item) => {
                            const displayType = section.type === "artist"
                                ? "artist"
                                : (item as Song | { type?: string }).type || section.type;

                            const typedItem = { ...item, type: displayType };

                            return section.type === "artist" ? (
                                <ArtistCard
                                    key={item.id}
                                    artist={typedItem as Artist}
                                    onClick={() => openModal(typedItem, [])}
                                    sectionType={section.type}
                                />
                            ) : (
                                <SongCard
                                    key={item.id}
                                    song={typedItem as Song}
                                    isAlbum={section.type !== "album" && typedItem.type === "album"}
                                    onClick={() => openModal(typedItem, section.data as Song[])}
                                    sectionType={section.type}
                                />
                            );
                        })
                    }
                </Section>
            ))}
        </main>
    );
}