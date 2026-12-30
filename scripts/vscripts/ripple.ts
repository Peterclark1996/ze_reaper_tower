import { Euler, type Vec3 } from "@s2ze/math"
import { CSDamageTypes, Instance } from "cs_script-extended"
import { error, isValidHuman } from "./helpers"

const BOSS_ARENA_HEIGHT = 3600
const NEEDED_JUMP_HEIGHT = 45
const RIPPLE_HEIGHT = BOSS_ARENA_HEIGHT + NEEDED_JUMP_HEIGHT

export class Ripple {
    constructor(props: { origin: Vec3 }) {
        const spawned = Instance.ForceSpawnTemplate({
            template: "spawnable_ripple_template",
            origin: props.origin,
            angles: new Euler(0, 0, 0)
        })

        if (!spawned) {
            error(`Failed to spawn ripple at origin: ${props.origin.toString()}`)
            return
        }

        spawned.spawnable_ripple_movelinear.Open()
        spawned.spawnable_ripple_particle1.Start()
        spawned.spawnable_ripple_particle2.Start()
        spawned.allEntities.forEach(entity => {
            entity.Kill({ delay: 2 })
        })
    }
}

Instance.OnScriptInput("rippleHitPlayer", ({ activator }) => {
    if (isValidHuman(activator)) {
        if (activator.GetAbsOrigin().z <= RIPPLE_HEIGHT) {
            activator.TakeDamage({ damage: 33, damageTypes: CSDamageTypes.SHOCK })
        }
    }
})
