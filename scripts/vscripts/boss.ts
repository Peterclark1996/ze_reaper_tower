import { Vec3 } from "@s2ze/math"
import { clearTimeout, setTimeout } from "@s2ze/scheduler"
import { CSDamageTypes, Entities, Instance } from "cs_script-extended"
import { resetFog } from "./common"
import { setFog } from "./fog"
import { announce, findHumans, findLocation, findZombies, isValidHuman, randomInt, randomItem } from "./helpers"
import { playMusic } from "./music"
import { Ripple } from "./ripple"

const HEALTH_PER_HUMAN_PHASE1 = 450
const HEALTH_PER_HUMAN_PHASE2 = 200

const BOSS_HUD_PANEL = "boss_hud"
const BOSS_BAR_PANEL = "boss_bar"

const ENRAGED_PERCENT = 25
const TRAIL_COLLAPSE_MS = 600

const ARMOR_SEGMENTS = 8
const PHASE_TWO_CRAWL_TIMES = [14, 22, 30, 36, 44, 52, 59, 68]
const FIRST_UNLOCKING_CRAWL = 0
const PHASE_TWO_REFILL_MS = 11000
const PHASE_TWO_START_MS = 12500

let bossHealth = 100
let bossMaxHealth = 100
const BossState = { Spawning: 0, Phase1: 1, Phase2: 2, Dead: 3, PhaseTransition: 4, Phase1Failed: 5, Phase2Failed: 6, ZmsReachedFinalPlatform: 7 }
let bossState: (typeof BossState)[keyof typeof BossState] = BossState.Spawning
let bossAttackCount = 0
let lockedSegments = 0
let canHandSlam = true

let currentHudPercent = -1
let currentTrailPercent = -1
let currentArmorPercent = -1
let trailCollapseTask: number | undefined
let lastHitClass = "HitB"
let lastIntroClass = "IntroB"

export const setupBoss = () => {
    hideBossHud()

    bossHealth = 100
    bossMaxHealth = 100
    bossState = BossState.Spawning
    bossAttackCount = 0
    lockedSegments = 0
    canHandSlam = true
    currentHudPercent = -1
    currentTrailPercent = -1
    currentArmorPercent = -1
    trailCollapseTask = undefined
    lastHitClass = "HitB"
}

const getArmorFloor = () => Math.ceil((bossMaxHealth * lockedSegments) / ARMOR_SEGMENTS)

const setArmorPercent = (percent: number) => {
    const hud = Entities.FindByName("hud")[0]
    if (!hud || percent === currentArmorPercent) {
        return
    }

    if (currentArmorPercent !== -1) {
        hud.SetHasClass(BOSS_HUD_PANEL, `Armor${currentArmorPercent}`, false)
    }
    hud.SetHasClass(BOSS_HUD_PANEL, `Armor${percent}`, true)
    currentArmorPercent = percent
}

const setLockedSegments = (segments: number) => {
    lockedSegments = Math.max(0, Math.min(ARMOR_SEGMENTS, segments))
    setArmorPercent(Math.ceil((getArmorFloor() / bossMaxHealth) * 100))
}

export const unlockNextArmorSegment = () => {
    if (bossState !== BossState.Phase2 || lockedSegments <= 0) {
        return
    }
    setLockedSegments(lockedSegments - 1)
}

const schedulePhaseTwoCrawls = () => {
    PHASE_TWO_CRAWL_TIMES.forEach((seconds, index) => {
        Entities.FireInput({ name: "fight_train", input: "StartForward", delay: seconds })

        if (index >= FIRST_UNLOCKING_CRAWL) {
            setTimeout(unlockNextArmorSegment, seconds * 1000)
        }
    })
}

const setTrailPercent = (percent: number) => {
    const hud = Entities.FindByName("hud")[0]
    if (!hud || percent < 0 || percent === currentTrailPercent) {
        return
    }

    if (currentTrailPercent !== -1) {
        hud.SetHasClass(BOSS_HUD_PANEL, `Trail${currentTrailPercent}`, false)
    }
    hud.SetHasClass(BOSS_HUD_PANEL, `Trail${percent}`, true)
    currentTrailPercent = percent
}

const resetTrail = (percent: number) => {
    if (trailCollapseTask !== undefined) {
        clearTimeout(trailCollapseTask)
        trailCollapseTask = undefined
    }
    setTrailPercent(percent)
}

const scheduleTrailCollapse = () => {
    if (trailCollapseTask !== undefined) {
        return
    }

    trailCollapseTask = setTimeout(() => {
        trailCollapseTask = undefined
        setTrailPercent(currentHudPercent)
    }, TRAIL_COLLAPSE_MS)
}

const showBossHud = () => {
    const hud = Entities.FindByName("hud")[0]
    if (!hud) {
        return
    }

    setBossHealthPercent(100)
    resetTrail(100)

    const nextIntroClass = lastIntroClass === "IntroA" ? "IntroB" : "IntroA"
    hud.SetHasClass(BOSS_HUD_PANEL, lastIntroClass, false)
    hud.SetHasClass(BOSS_HUD_PANEL, nextIntroClass, true)
    lastIntroClass = nextIntroClass

    hud.SetHasClass(BOSS_HUD_PANEL, "BossActive", true)
}

const hideBossHud = () => {
    const hud = Entities.FindByName("hud")[0]
    if (!hud) {
        return
    }

    hud.SetHasClass(BOSS_HUD_PANEL, "BossActive", false)
    hud.SetHasClass(BOSS_HUD_PANEL, "Enraged", false)
    hud.SetHasClass(BOSS_HUD_PANEL, lastHitClass, false)
    hud.SetHasClass(BOSS_HUD_PANEL, "Phase2", false)
    hud.SetHasClass(BOSS_HUD_PANEL, "Refilling", false)
    resetTrail(currentHudPercent)

    hud.SetHasClass(BOSS_HUD_PANEL, `Hp${currentHudPercent}`, false)
    hud.SetHasClass(BOSS_HUD_PANEL, `Trail${currentTrailPercent}`, false)
    currentHudPercent = -1
    currentTrailPercent = -1

    setLockedSegments(0)
}

const setBossHealthPercent = (percent: number) => {
    const nextPercent = Math.max(0, Math.min(100, Math.ceil(percent)))
    if (nextPercent === currentHudPercent) {
        return
    }

    const hud = Entities.FindByName("hud")[0]
    if (!hud) {
        return
    }

    if (currentHudPercent !== -1) {
        hud.SetHasClass(BOSS_HUD_PANEL, `Hp${currentHudPercent}`, false)
    }
    hud.SetHasClass(BOSS_HUD_PANEL, `Hp${nextPercent}`, true)
    hud.SetDialogVariableString(BOSS_BAR_PANEL, "hp", nextPercent.toString())
    hud.SetHasClass(BOSS_HUD_PANEL, "Enraged", nextPercent > 0 && nextPercent <= ENRAGED_PERCENT)

    // Flip between HitA / HitB so the shake animation restarts on every drop
    if (nextPercent < currentHudPercent) {
        const nextHitClass = lastHitClass === "HitA" ? "HitB" : "HitA"
        hud.SetHasClass(BOSS_HUD_PANEL, lastHitClass, false)
        hud.SetHasClass(BOSS_HUD_PANEL, nextHitClass, true)
        lastHitClass = nextHitClass
    }

    currentHudPercent = nextPercent

    if (nextPercent >= currentTrailPercent) {
        resetTrail(nextPercent)
    } else {
        scheduleTrailCollapse()
    }
}

Instance.OnScriptInput("startBoss", () => {
    bossMaxHealth = Math.max(1, findHumans().length * HEALTH_PER_HUMAN_PHASE1)
    bossHealth = bossMaxHealth

    setTimeout(() => {
        setFog({ color: { r: 0, g: 0, b: 0 }, maxOpacity: 1, startDistance: 500, endDistance: 3500 })
        playMusic({ music: "boss_phase1" })
        showBossHud()
    }, 5200)

    Entities.FireInput({ name: "fight_boss_model", input: "Enable", delay: 4 })
    Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "rise", delay: 4 })
    Entities.FireInput({ name: "fight_handplace", input: "StartSound", delay: 5.2 })
    setTimeout(() => {
        canHandSlam = false
    }, 88000)
    Entities.FireInput({ name: "script", input: "RunScriptInput", value: "killIfStillPhaseOne", delay: 96 })

    setTimeout(() => {
        bossState = BossState.Phase1
    }, 6000)

    setTimeout(() => {
        if (bossState === BossState.Phase1) {
            Entities.FireInput({ name: "script", input: "RunScriptInput", value: "randomBossAttack" })
            announce("Get ready to jump!")
        }
    }, 12000)
})

Instance.OnScriptInput("randomBossAttack", () => {
    if (!canHandSlam) {
        return
    }

    const attack = bossAttackCount >= 5 ? "slamBoth" : randomItem(["slamLeft", "slamRight"])
    switch (attack) {
        case "slamLeft":
            Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "slam_left" })
            setTimeout(() => {
                if (bossState === BossState.Phase1) {
                    new Ripple({ origin: findLocation("fight_left_ripple").position })
                }
            }, 2200)
            break
        case "slamRight":
            Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "slam_right" })
            setTimeout(() => {
                if (bossState === BossState.Phase1) {
                    new Ripple({ origin: findLocation("fight_right_ripple").position })
                }
            }, 2200)
            break
        case "slamBoth":
            Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "slam_both" })
            setTimeout(() => {
                if (bossState === BossState.Phase1) {
                    new Ripple({ origin: findLocation("fight_left_ripple").position })
                    new Ripple({ origin: findLocation("fight_right_ripple").position })
                }
            }, 2200)
            bossAttackCount = 0
            break
    }

    bossAttackCount++

    setTimeout(() => {
        if (bossState === BossState.Phase1) {
            Entities.FireInput({ name: "script", input: "RunScriptInput", value: "randomBossAttack" })
        }
    }, 7000)
})

Instance.OnScriptInput("hitBoss", () => {
    if (bossState !== BossState.Phase1 && bossState !== BossState.Phase2) {
        return
    }

    if (bossState === BossState.Phase2 && bossHealth <= getArmorFloor()) {
        return
    }
    bossHealth--
    setBossHealthPercent((bossHealth / bossMaxHealth) * 100)

    if (bossHealth <= 0) {
        if (bossState === BossState.Phase1) {
            startPhaseTwo()
        } else if (bossState === BossState.Phase2) {
            killBoss()
        }
    }
})

Instance.OnScriptInput("touchBoss", ({ activator }) => {
    if (isValidHuman(activator)) {
        activator.TakeDamage({ damage: 9999999, damageTypes: CSDamageTypes.SHOCK })
    }
})

Instance.OnScriptInput("killIfStillPhaseOne", () => {
    if (bossState !== BossState.Phase1) {
        return
    }

    Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "roar" })

    setTimeout(() => {
        if (bossState !== BossState.Phase1) {
            return
        }

        bossState = BossState.Phase1Failed
        announce("You failed to kill the reaper in time")
        announce("You failed to kill the reaper in time", 1)
        announce("You failed to kill the reaper in time", 2)
        Entities.FireInput({ name: "fight_roar", input: "StartSound" })
        Entities.FireInput({ name: "fight_roar_particle", input: "Start" })
        Entities.FireInput({ name: "fight_failphase1_hurt", input: "Enable" })
    }, 3000)
})

Instance.OnScriptInput("killIfStillPhaseTwo", () => {
    if (bossState !== BossState.Phase2) {
        return
    }

    bossState = BossState.Phase2Failed
    announce("You failed to kill the reaper in time")

    Entities.FireInput({ name: "fight_failphase2_hurt", input: "Enable" })
    setTimeout(() => {
        findHumans().forEach(human => {
            human.TakeDamage({ damage: 9999999, damageTypes: CSDamageTypes.SHOCK })
        })
    }, 1500)
})

const startPhaseTwo = () => {
    bossState = BossState.PhaseTransition

    schedulePhaseTwoCrawls()

    setTimeout(refillForPhaseTwo, PHASE_TWO_REFILL_MS)

    setTimeout(() => {
        playMusic({ music: "boss_phase2" })
        bossState = BossState.Phase2
        Entities.FireInput({ name: "script", input: "RunScriptInput", value: "killIfStillPhaseTwo", delay: 63.5 })
    }, PHASE_TWO_START_MS)

    Entities.FireInput({ name: "fight_fogwall1", input: "Kill", delay: 1 })
    Entities.FireInput({ name: "fight_damagering1", input: "Kill", delay: 1 })

    announce("The way is clearing, fall back!", 2)

    Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "crawl" })
    Entities.FireInput({ name: "fight_boss_model", input: "SetIdleAnimationLooping", value: "idle_end", delay: 1 })

    Entities.FireInput({ name: "fight_roar", input: "StartSound", delay: 11 })
    Entities.FireInput({ name: "fight_zmblocker", input: "Break", delay: 14 })

    announce("Dont let the zombies reach the final platform!", 52)
    announce("Dont let the zombies reach the final platform!", 59)
}

const refillForPhaseTwo = () => {
    const hud = Entities.FindByName("hud")[0]
    if (!hud || bossState !== BossState.PhaseTransition) {
        return
    }

    bossMaxHealth = Math.max(1, findHumans().length * HEALTH_PER_HUMAN_PHASE2)
    bossHealth = bossMaxHealth

    hud.SetHasClass(BOSS_HUD_PANEL, "Refilling", true)
    hud.SetHasClass(BOSS_HUD_PANEL, "Phase2", true)
    setLockedSegments(ARMOR_SEGMENTS)
    setBossHealthPercent(100)

    setTimeout(() => {
        Entities.FindByName("hud")[0]?.SetHasClass(BOSS_HUD_PANEL, "Refilling", false)
    }, 1600)
}

const finalTpOrigin = findLocation("fight_finaltporigin")
const finalTpDesitination = findLocation("fight_finaltpdestination")
const finalZmTpDestination = findLocation("zmreset_finale")
const offsetBetweenFinalTpOriginAndDestination = finalTpDesitination.position.subtract(finalTpOrigin.position)
const killBoss = () => {
    resetFog()
    bossState = BossState.Dead

    Entities.FireInput({ name: "zr_disable_respawn", input: "Trigger" })

    findHumans().forEach(human => {
        const currentPosition = human.GetAbsOrigin()
        const distanceToOrigin = currentPosition.distance(finalTpOrigin.position)

        if (distanceToOrigin > 256) {
            human.Teleport({ position: finalTpDesitination.position.add(new Vec3(randomInt(-128, 128), randomInt(-128, 128), 32)) })
        } else {
            human.Teleport({
                position: currentPosition.add(offsetBetweenFinalTpOriginAndDestination).add(new Vec3(0, 0, 1))
            })
        }
    })

    findZombies().forEach(zombie => {
        zombie.Teleport({ position: finalZmTpDestination.position })
    })

    Entities.FireInput({ name: "fight_boss_hurt", input: "Kill" })
    Entities.FireInput({ name: "fight_deathfade", input: "Fade" })
    Entities.FireInput({ name: "fight_boss_model", input: "SetAnimation", value: "death", delay: 0.1 })
    Entities.FireInput({ name: "fight_death", input: "StartSound", delay: 0.1 })
    Entities.FireInput({ name: "fight_train", input: "StartForward", delay: 0.1 })
    Entities.FireInput({ name: "fight_boss_model", input: "Kill", delay: 8 })
    Entities.FireInput({ name: "ending_skybox", input: "Open", delay: 8 })
    Entities.FireInput({ name: "ending_particle", input: "Start", delay: 8 })

    announce("You have defeated the reaper!", 8)
    announce("Congratulations!", 8.5)

    setTimeout(() => {
        findZombies().forEach(zombie => {
            zombie.TakeDamage({ damage: 9999999 })
        })
    }, 15000)

    hideBossHud()
}

Instance.OnScriptInput("touchFinalPlatform", ({ activator }) => {
    if (bossState !== BossState.Phase2) {
        return
    }

    if (isValidHuman(activator)) {
        return
    }

    bossState = BossState.ZmsReachedFinalPlatform
    announce("Zombies made it to the final platform")
    announce("You failed!", 0.5)

    findHumans().forEach(human => {
        human.TakeDamage({ damage: 25, damageTypes: CSDamageTypes.SHOCK })
        setTimeout(() => {
            human.TakeDamage({ damage: 25, damageTypes: CSDamageTypes.SHOCK })
        }, 1000)
        setTimeout(() => {
            human.TakeDamage({ damage: 25, damageTypes: CSDamageTypes.SHOCK })
        }, 2000)
        setTimeout(() => {
            human.TakeDamage({ damage: 25, damageTypes: CSDamageTypes.SHOCK })
        }, 3000)
        setTimeout(() => {
            human.TakeDamage({ damage: 25, damageTypes: CSDamageTypes.SHOCK })
        }, 4000)
    })
})
