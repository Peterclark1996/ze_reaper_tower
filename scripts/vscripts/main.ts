import { Vec3 } from "@s2ze/math"
import { clearTasks, runSchedulerTick, setTimeout } from "@s2ze/scheduler"
import { Console, Entities, Instance } from "cs_script-extended"
import { setFog } from "./fog"
import { announce, error, findLocations, shuffle } from "./helpers"
import "./boss"
import { setupBoss } from "./boss"
import { resetFog, setupSpawnTp, triggerZmTpAfter15Seconds } from "./common"
import { playMusic, setupMusic } from "./music"

Console.ServerCommand("mp_roundtime 15")

Instance.SetThink(() => {
    const currentTime = Instance.GetGameTime()
    Instance.SetNextThink(currentTime)
    runSchedulerTick()
})

Instance.SetNextThink(Instance.GetGameTime())

let pickedUpSkull1 = false
let pickedUpSkull2 = false
let pickedUpSkull3 = false
let pickedUpSkull4 = false
let triggeredSkull1 = false
let triggeredSkull2 = false
let triggeredSkull3 = false
let triggeredSkull4 = false

Instance.OnRoundStart(() => {
    clearTasks()

    resetFog()
    setupSpawnTp()
    setupMusic()
    setupBoss()
    pickedUpSkull1 = false
    pickedUpSkull2 = false
    pickedUpSkull3 = false
    pickedUpSkull4 = false
    triggeredSkull1 = false
    triggeredSkull2 = false
    triggeredSkull3 = false
    triggeredSkull4 = false

    setTimeout(() => {
        Console.ServerCommand("say Created by Vynd")
    }, 5000)

    const possibleSkullLocations = shuffle(findLocations("portal_possibleskull"))
    Entities.FireInput({ name: "portal_possibleskull", input: "Kill" })

    const location1 = possibleSkullLocations[0]
    const location2 = possibleSkullLocations[1]
    const location3 = possibleSkullLocations[2]
    const location4 = possibleSkullLocations[3]

    if (!location1 || !location2 || !location3 || !location4) {
        error("Not enough possible skull locations found")
        return
    }

    Entities.FindByName("portal_pickupskull1")[0]?.Teleport({ position: location1.position, angles: location1.angles })
    Entities.FindByName("portal_pickupskull2")[0]?.Teleport({ position: location2.position, angles: location2.angles })
    Entities.FindByName("portal_pickupskull3")[0]?.Teleport({ position: location3.position, angles: location3.angles })
    Entities.FindByName("portal_pickupskull4")[0]?.Teleport({ position: location4.position, angles: location4.angles })
})

Instance.OnScriptInput("triggerSpawnGate", () => {
    announce("Gates opening in 30 seconds")
    announce("Gates opening in 10 seconds", 20)
    announce("Gates opening", 30)
    Entities.FireInput({ name: "spawn_gate", input: "Open", delay: 30 })
    Entities.FireInput({ name: "spawn_bocker", input: "Break", delay: 30 })
})

Instance.OnScriptInput("skullHint1", () => announce("Find the four skulls and place them on their plinths"))
Instance.OnScriptInput("skullHint2", () => announce("Place the four skulls on their plinths"))

Instance.OnScriptInput("triggerSkull1", () => triggerSkull("1"))
Instance.OnScriptInput("triggerSkull2", () => triggerSkull("2"))
Instance.OnScriptInput("triggerSkull3", () => triggerSkull("3"))
Instance.OnScriptInput("triggerSkull4", () => triggerSkull("4"))

Instance.OnScriptInput("pickupSkull1", () => pickupSkull("1"))
Instance.OnScriptInput("pickupSkull2", () => pickupSkull("2"))
Instance.OnScriptInput("pickupSkull3", () => pickupSkull("3"))
Instance.OnScriptInput("pickupSkull4", () => pickupSkull("4"))

const pickupSkull = (skullNumber: "1" | "2" | "3" | "4") => {
    Entities.FireInput({ name: `portal_pickupskull${skullNumber}`, input: "Kill" })

    if (skullNumber === "1" && !pickedUpSkull1) {
        announce(`Skull picked up`)

        pickedUpSkull1 = true
    }

    if (skullNumber === "2" && !pickedUpSkull2) {
        announce(`Skull picked up`)
        pickedUpSkull2 = true
    }

    if (skullNumber === "3" && !pickedUpSkull3) {
        announce(`Skull picked up`)
        pickedUpSkull3 = true
    }

    if (skullNumber === "4" && !pickedUpSkull4) {
        announce(`Skull picked up`)
        pickedUpSkull4 = true
    }
}

const triggerSkull = (skullNumber: "1" | "2" | "3" | "4") => {
    if (triggeredSkull1 && triggeredSkull2 && triggeredSkull3 && triggeredSkull4) {
        return
    }

    if (skullNumber === "1" && pickedUpSkull1 && !triggeredSkull1) {
        announce(`Skull placed`)
        Entities.FireInput({ name: `portal_placedskull${skullNumber}`, input: "Enable" })
        Entities.FireInput({ name: `portal_placesound${skullNumber}`, input: "StartSound" })
        triggeredSkull1 = true
    }

    if (skullNumber === "2" && pickedUpSkull2 && !triggeredSkull2) {
        announce(`Skull placed`)
        Entities.FireInput({ name: `portal_placedskull${skullNumber}`, input: "Enable" })
        Entities.FireInput({ name: `portal_placesound${skullNumber}`, input: "StartSound" })
        triggeredSkull2 = true
    }

    if (skullNumber === "3" && pickedUpSkull3 && !triggeredSkull3) {
        announce(`Skull placed`)
        Entities.FireInput({ name: `portal_placedskull${skullNumber}`, input: "Enable" })
        Entities.FireInput({ name: `portal_placesound${skullNumber}`, input: "StartSound" })
        triggeredSkull3 = true
    }

    if (skullNumber === "4" && pickedUpSkull4 && !triggeredSkull4) {
        announce(`Skull placed`)
        Entities.FireInput({ name: `portal_placedskull${skullNumber}`, input: "Enable" })
        Entities.FireInput({ name: `portal_placesound${skullNumber}`, input: "StartSound" })
        triggeredSkull4 = true
    }

    if (triggeredSkull1 && triggeredSkull2 && triggeredSkull3 && triggeredSkull4) {
        playMusic({ music: "burning_crusade_intro" })
        announce(`All skulls placed`)
        announce(`Ritual starting...`, 2)
        Entities.FireInput({ name: "portal_ritual", input: "Start", delay: 2 })
        Entities.FireInput({ name: "portal_ritual_sound", input: "StartSound", delay: 2 })
        Entities.FireInput({ name: "portal_placedskull1", input: "SetAnimation", value: "rise_and_drop", delay: 12 })
        Entities.FireInput({ name: "portal_placedskull2", input: "SetAnimation", value: "rise_and_drop", delay: 12 })
        Entities.FireInput({ name: "portal_placedskull3", input: "SetAnimation", value: "rise_and_drop", delay: 12 })
        Entities.FireInput({ name: "portal_placedskull4", input: "SetAnimation", value: "rise_and_drop", delay: 12 })

        Entities.FireInput({ name: "portal_crack_sound", input: "StartSound", delay: 28 })
        Entities.FireInput({ name: "portal_movelinear_left", input: "Open", delay: 28 })
        Entities.FireInput({ name: "portal_movelinear_right", input: "Open", delay: 28 })
        Entities.FireInput({ name: "portal_particle_right", input: "Start", delay: 31 })
        Entities.FireInput({ name: "portal_particle_left", input: "Start", delay: 31 })
        Entities.FireInput({ name: "portal_blocker", input: "Break", delay: 32 })
        Entities.FireInput({ name: "portal_ritual", input: "Stop", delay: 28 })

        setTimeout(() => {
            playMusic({ music: "through_the_portal" })
        }, 37000)

        setTimeout(() => triggerZmTpAfter15Seconds({ resetTriggerName: "zmresettrigger_spawn", resetPositionNames: "zmreset_gate" }), 45000)
    }
}

Instance.OnScriptInput("triggerGate", () => {
    openBlocker({ displayName: "Gate", name: "gate", delay: 30 })

    setTimeout(() => triggerZmTpAfter15Seconds({ resetTriggerName: "zmresettrigger_gate", resetPositionNames: "zmreset_courtyard" }), 35000)
})

Instance.OnScriptInput("triggerSwipe", () => {
    startSpookyBossAffects()
    announce("Whats that...")
    Entities.FireInput({ name: "swipe_boss_model", input: "Enable", delay: 1 })
    Entities.FireInput({ name: "swipe_boss_model", input: "SetAnimation", value: "swipe", delay: 1 })
    announce("Watch out, its the reaper", 2)
    Entities.FireInput({ name: "swipe_roar", input: "StartSound", delay: 3 })
    Entities.FireInput({ name: "swipe_particle_wall", input: "Start", delay: 6.25 })
    Entities.FireInput({ name: "swipe_hurt", input: "Enable", delay: 6.6 })
    Entities.FireInput({ name: "swipe_particle_wall", input: "Stop", delay: 6.75 })
    Entities.FireInput({ name: "swipe_particle_stairs", input: "Start", delay: 6.75 })
    Entities.FireInput({ name: "swipe_breakable", input: "Break", delay: 6.75 })
    Entities.FireInput({ name: "swipe_smash", input: "StartSound", delay: 6.75 })
    Entities.FireInput({ name: "swipe_hurt", input: "Disable", delay: 6.75 })

    setTimeout(() => {
        playMusic({ music: "elden_ring_character_creation" })
    }, 6750)

    Entities.FireInput({ name: "swipe_boss_model", input: "Disable", delay: 10 })
})

Instance.OnScriptInput("triggerStairs1", () => {
    openBlocker({ displayName: "Stairs", name: "stairs1", delay: 30 })
})

Instance.OnScriptInput("triggerStairs2", () => {
    openBlocker({ displayName: "Stairs", name: "stairs2", delay: 45 })

    setTimeout(() => triggerZmTpAfter15Seconds({ resetTriggerName: "zmresettrigger_courtyard", resetPositionNames: "zmreset_church" }), 60000)
})

Instance.OnScriptInput("triggerBridge", () => {
    setTimeout(startSpookyBossAffects, 32000)

    Entities.FireInput({ name: "bridge_boss_model", input: "Enable", delay: 33 })
    Entities.FireInput({ name: "bridge_boss_model", input: "SetAnimation", value: "bridge", delay: 33 })
    announce("Watch out the reaper is back", 33)
    Entities.FireInput({ name: "bridge_righthand_template", input: "ForceSpawn", delay: 35 })
    Entities.FireInput({ name: "bridge_lefthand_template", input: "ForceSpawn", delay: 37.5 })
    announce("Take cover behind the boxes", 37.5)
    Entities.FireInput({ name: "bridge_roar", input: "StartSound", delay: 40 })
    Entities.FireInput({ name: "bridge_roar_hurt", input: "Enable", delay: 40 })
    Entities.FireInput({ name: "bridge_roar_particle", input: "Start", delay: 40 })
    Entities.FireInput({ name: "bridge_roar_particle", input: "Stop", delay: 42 })
    Entities.FireInput({ name: "bridge_roar_hurt", input: "Disable", delay: 42.5 })

    Entities.FireInput({ name: "bridge_boss_model", input: "Disable", delay: 45 })

    openBlocker({ displayName: "Bridge", name: "bridge", delay: 45 })

    setTimeout(() => {
        playMusic({ music: "burning_crusade" })
    }, 45000)

    setTimeout(() => triggerZmTpAfter15Seconds({ resetTriggerName: "zmresettrigger_bridge", resetPositionNames: "zmreset_tower" }), 65000)

    announce("Lift leaving in 45 seconds", 85)
    announce("Lift leaving in 30 seconds", 100)
    announce("Lift leaving in 10 seconds", 120)
    announce("Lift leaving", 130)
    Entities.FireInput({ name: "finallift_train", input: "StartForward", delay: 130 })

    setTimeout(() => triggerZmTpAfter15Seconds({ resetTriggerName: "zmresettrigger_tower", resetPositionNames: "zmreset_boss" }), 135000)
})

const startSpookyBossAffects = () => {
    Entities.FireInput({ name: "scary_sound", input: "StartSound" })
    setFog({ color: { r: 0, g: 0, b: 0 }, maxOpacity: 1, startDistance: 100, endDistance: 1500 })

    setTimeout(() => {
        resetFog()
    }, 10000)
}

const openBlocker = (params: { displayName: string; name: string; delay: number }) => {
    announce(`${params.displayName} opening in ${params.delay} seconds`)
    if (params.delay > 30) {
        announce(`${params.displayName} opening in 30 seconds`, params.delay - 30)
    }
    if (params.delay > 10) {
        announce(`${params.displayName} opening in 10 seconds`, params.delay - 10)
    }
    announce(`${params.displayName} open`, params.delay)
    Entities.FireInput({ name: `${params.name}_blocker`, input: "Kill", delay: params.delay })
    Entities.FireInput({ name: `${params.name}_particle`, input: "Stop", delay: params.delay })
    Entities.FireInput({ name: `${params.name}_hurt`, input: "Kill", delay: params.delay })
}

Instance.OnScriptInput("liftFix", ({ activator }) => {
    if (!activator) {
        return
    }
    const position = activator.GetAbsOrigin()
    activator.Teleport({ position: new Vec3(position.x, position.y, 3616) })
})
