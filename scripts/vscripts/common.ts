import { Euler, Vec3 } from "@s2ze/math"
import { setTimeout } from "@s2ze/scheduler"
import { CSDamageTypes, type CSPlayerPawn, Entities, type EntityNameOfClass, Instance } from "cs_script-extended"
import { setFog } from "./fog"
import { announce, error, findLocation, findLocations, isValidHuman, isValidZombie, randomInt, randomItem } from "./helpers"

let currentPlayerResetPositions = [findLocation("zmreset_spawn")]

export const resetFog = () => setFog({ color: { r: 146, g: 155, b: 156 }, maxOpacity: 0.05, startDistance: 500, endDistance: 5000 })

export const setupSpawnTp = () => {
    currentPlayerResetPositions = [findLocation("zmreset_spawn")]
}

export const triggerZmTpAfter15Seconds = (params: {
    resetTriggerName: EntityNameOfClass<"trigger_multiple">
    resetPositionNames: EntityNameOfClass<"info_target">
}) => {
    const locations = findLocations(params.resetPositionNames)
    locations.forEach(location => {
        Instance.ForceSpawnTemplate({ template: "zmreseteffect_template", origin: location.position, angles: location.angles })
    })
    announce("Zombie teleport starting in 15 seconds")
    announce("Zombie teleport starting in 10 seconds", 10)
    announce("Zombie teleport started", 15)
    setTimeout(() => {
        currentPlayerResetPositions = locations
    }, 15000)
    Entities.FireInput({ name: params.resetTriggerName, input: "Enable", delay: 15.5 })
}

Instance.OnScriptInput("resetZombie", ({ activator }) => {
    if (isValidZombie(activator)) {
        resetPlayer(activator)
        return
    }
})

Instance.OnScriptInput("resetPlayer", ({ activator }) => {
    if (isValidHuman(activator)) {
        activator.TakeDamage({ damage: 35, damageTypes: CSDamageTypes.SHOCK })
        resetPlayer(activator)
        return
    }

    if (isValidZombie(activator)) {
        resetPlayer(activator)
        return
    }
})

const bossResetLocation = findLocation("zmreset_boss")

const resetPlayer = (player: CSPlayerPawn) => {
    const bossTrainTpPosition = Entities.FindByName("fight_train")[0]
        ?.GetAbsOrigin()
        ?.add(new Vec3(500, 0, 0))
    if (!bossTrainTpPosition) {
        error("Fight train not found")
        return
    }

    setTimeout(
        () => {
            const tpLocation = randomItem(currentPlayerResetPositions)
            if (!tpLocation) {
                player.TakeDamage({ damage: 99999, damageTypes: CSDamageTypes.SHOCK })
                return
            }

            if (bossResetLocation.position.x < bossTrainTpPosition.x) {
                player.Teleport({
                    position: tpLocation.position.add(new Vec3(0, 0, 128)),
                    angles: tpLocation.angles,
                    velocity: new Vec3(randomInt(-100, 100), randomInt(-100, 100), randomInt(-100, 100))
                })
            } else {
                player.Teleport({
                    position: bossTrainTpPosition.add(new Vec3(0, 0, -350)),
                    angles: new Euler(0, 180, 0),
                    velocity: new Vec3(0, 0, 0)
                })
            }
        },
        randomInt(100, 1000)
    )
}
