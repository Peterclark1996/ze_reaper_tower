import { Euler, Vec3 } from "@s2ze/math"
import { setTimeout } from "@s2ze/scheduler"
import { Team } from "@s2ze/types"
import { Console, CSPlayerPawn, Entities, type Entity, type EntityNameArg } from "cs_script-extended"

export const triggerRoundDraw = () => Entities.FireInput({ name: "map_parameters", input: "FireWinCondition", value: "10", delay: 1 })

export type Widen<T> = T extends number
    ? number
    : T extends string
      ? string
      : T extends boolean
        ? boolean
        : T extends object
          ? { [K in keyof T]: Widen<T[K]> }
          : T

export const findPlayers = () => Entities.FindByClass("player").filter(player => player.IsValid() && player.IsAlive())
export const findHumans = () => findPlayers().filter(player => player.GetTeamNumber() === Team.CT)
export const findZombies = () => findPlayers().filter(player => player.GetTeamNumber() === Team.T)

export const findLocations = (name: string) =>
    Entities.FindByName(name).map(location => ({
        name: location.GetEntityName(),
        position: new Vec3(location.GetAbsOrigin()),
        angles: new Euler(location.GetAbsAngles())
    }))

export const findLocation = (name: EntityNameArg) => {
    const location = Entities.FindByName(name)[0]
    if (!location) {
        error(`findLocation: Location not found for name '${name}'`)
        return { name, position: new Vec3(0, 0, 0), angles: new Euler(0, 0, 0) }
    }
    return { name: location.GetEntityName(), position: new Vec3(location.GetAbsOrigin()), angles: new Euler(location.GetAbsAngles()) }
}

export const getEntityId = (entity: Entity | string) => {
    const name = typeof entity === "string" ? entity : entity.GetEntityName()
    const id = name.split("_").at(-1)

    if (!id) {
        error(`getEntityId: Entity ID not found for entity '${name}'`)
        return "unknown"
    }

    return id
}

export const announce = (message: string, delay?: number) =>
    Entities.FireInput({ name: "server", input: "Command", value: `say *${message.replaceAll("\n", " ").trim().toUpperCase()}*`, delay })

export const error = (message: string) => Console.Log(`[ERROR]: ${message}`)

export function randomItem<T, TArr extends readonly [T, ...T[]]>(arr: TArr): TArr[number]
export function randomItem<T>(arr: readonly T[]): T | undefined
export function randomItem<T>(arr: readonly T[]) {
    const index = Math.floor(Math.random() * arr.length)
    return arr[index]
}

export const removeRandomItem = <TItem>(arr: TItem[]): TItem[] => {
    const newArray = shuffle(arr)
    const [_, ...result] = newArray
    return result
}

export const randomInt = (min: number, max: number): number => {
    if (!Number.isInteger(min) || !Number.isInteger(max)) {
        throw new Error("min and max must be integers")
    }

    if (min > max) {
        throw new Error("min must be less than or equal to max")
    }

    return Math.floor(Math.random() * (max - min + 1)) + min
}

export const shuffle = <TItem>(arr: TItem[]): TItem[] => {
    const copy = [...arr]
    const result: TItem[] = []
    while (copy.length > 0) {
        const index = Math.floor(Math.random() * copy.length)
        // biome-ignore lint/style/noNonNullAssertion: Too lazy to change this
        result.push(copy[index]!)
        copy.splice(index, 1)
    }
    return result
}

export const groupBy = <TKey extends string, TValue>(array: TValue[], getKey: (value: TValue) => TKey | undefined): Record<TKey, TValue[]> =>
    array.reduce(
        (acc, value) => {
            const key = getKey(value)
            if (key === undefined) {
                return acc
            }

            return { ...acc, [key]: [...(acc[key] ?? []), value] }
        },
        {} as Record<TKey, TValue[]>
    )

export const clamp = (params: { value: number; min: number; max: number }): number => Math.max(params.min, Math.min(params.value, params.max))

export const trimString = (string: string, maxLength: number): string => (string.length > maxLength ? string.substring(0, maxLength) : string)

export const sleepSeconds = async (seconds: number) => new Promise(resolve => setTimeout(resolve, seconds * 1000))

export const isValidHuman = (entity: Entity | undefined): entity is CSPlayerPawn => {
    if (!entity || !(entity instanceof CSPlayerPawn)) {
        return false
    }

    if (!entity.IsAlive() || entity.GetTeamNumber() !== Team.CT) {
        return false
    }

    return true
}

export const isValidZombie = (entity: Entity | undefined): entity is CSPlayerPawn => {
    if (!entity || !(entity instanceof CSPlayerPawn)) {
        return false
    }

    if (!entity.IsAlive() || entity.GetTeamNumber() !== Team.T) {
        return false
    }

    return true
}

export const convert256RgbForControlPoint = (color: { r: number; g: number; b: number }) => `${color.r / 255} ${color.g / 255} ${color.b / 255}`
export const convert256RgbForSetColor = (color: { r: number; g: number; b: number }) => `${color.r} ${color.g} ${color.b}`
