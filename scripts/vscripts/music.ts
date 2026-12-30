import { Entities } from "cs_script-extended"
import { error } from "./helpers"

const playableMusic = ["burning_crusade_intro", "elden_ring_character_creation", "through_the_portal", "burning_crusade", "boss_phase1", "boss_phase2"] as const

let isLooping = false
let lastPlayedMusic: (typeof playableMusic)[number] | undefined

export const setupMusic = () => {
    playableMusic.forEach(m => {
        const entity = Entities.FindByName(`music_${m}`)[0]

        if (entity === undefined) {
            error(`music_${m} not found`)
            return
        }

        Entities.ConnectOutput({
            target: entity,
            output: "OnSoundFinished",
            callback: () => {
                if (!isLooping) {
                    return
                }

                if (lastPlayedMusic !== m) {
                    return
                }

                Entities.FireInput({ name: `music_${lastPlayedMusic}`, input: "StartSound" })
            }
        })
    })
}

export const playMusic = (params: { music: (typeof playableMusic)[number]; loop?: boolean }) => {
    isLooping = params.loop ?? false
    lastPlayedMusic = params.music

    Entities.FireInput({ name: `music_${params.music}`, input: "StartSound" })

    playableMusic
        .filter(m => m !== params.music)
        .forEach(m => {
            Entities.FireInput({ name: `music_${m}`, input: "StopSound" })
        })
}
