import { Entities } from "cs_script-extended"
import { convert256RgbForSetColor, type Widen } from "./helpers"

const ENV_GRADIENT_FOG = "fog_gradient" as const

const DEFAULT_GRADIENT = {
    startDistance: 10000,
    endDistance: 10000,
    startHeight: 10000,
    endHeight: 10000,
    maxOpacity: 1,
    falloffExponent: 2, // Distance Falloff Exponent
    verticalExponent: 2, // Height Falloff Exponent
    color: { r: 0, g: 0, b: 0 },
    strength: 1, // Fog Color Multiplier
    farZ: -1
} as const

export const setFog = (gradient: Partial<Widen<typeof DEFAULT_GRADIENT>>) => {
    const defaultedGradient = { ...DEFAULT_GRADIENT, ...gradient }
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogStartDistance", value: defaultedGradient.startDistance })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogEndDistance", value: defaultedGradient.endDistance })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogStartHeight", value: defaultedGradient.startHeight })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogEndHeight", value: defaultedGradient.endHeight })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogMaxOpacity", value: defaultedGradient.maxOpacity })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogFalloffExponent", value: defaultedGradient.falloffExponent })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogVerticalExponent", value: defaultedGradient.verticalExponent })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogColor", value: convert256RgbForSetColor(defaultedGradient.color) })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFogStrength", value: defaultedGradient.strength })
    Entities.FireInput({ name: ENV_GRADIENT_FOG, input: "SetFarZ", value: defaultedGradient.farZ })
}
