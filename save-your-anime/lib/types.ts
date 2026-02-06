// Anime types from Jikan API
export interface JikanAnime {
    mal_id: number
    title: string
    title_english: string | null
    title_japanese: string | null
    images: {
        jpg: {
            image_url: string
            small_image_url: string
            large_image_url: string
        }
        webp: {
            image_url: string
            small_image_url: string
            large_image_url: string
        }
    }
    synopsis: string | null
    score: number | null
    episodes: number | null
    status: string
    duration: string | null
    rating: string | null
    type: string | null
    members: number | null
    aired: {
        from: string | null
        to: string | null
        string: string | null
    }
    genres: { mal_id: number; name: string }[]
    studios: { mal_id: number; name: string }[]
    year: number | null
    season: string | null
}

export interface JikanSearchResponse {
    data: JikanAnime[]
    pagination: {
        last_visible_page: number
        has_next_page: boolean
        current_page: number
    }
}

// User list types
export type ListStatus = 'watching' | 'completed' | 'planning' | 'dropped'

export type Rating = 'masterpiece' | 'great' | 'good' | 'decent' | 'bad' | null

export const RATING_OPTIONS: { value: Rating; label: string; emoji: string }[] = [
    { value: 'masterpiece', label: 'Masterpiece', emoji: '🏆' },
    { value: 'great', label: 'Great', emoji: '⭐' },
    { value: 'good', label: 'Good', emoji: '👍' },
    { value: 'decent', label: 'Decent', emoji: '😐' },
    { value: 'bad', label: 'Bad', emoji: '👎' },
]

export interface AnimeListEntry {
    id: string
    user_id: string
    mal_id: number
    title: string
    image_url: string | null
    status: ListStatus
    rating: Rating
    notes: string | null
    episodes_watched: number | null
    total_episodes: number | null
    created_at: string
    updated_at: string
}

export interface Profile {
    id: string
    username: string
    display_name: string | null
    is_public: boolean
    created_at: string
}
