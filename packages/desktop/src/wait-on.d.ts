declare module "wait-on" {
  export default function waitOn(options: {
    readonly resources: readonly string[]
    readonly timeout?: number
  }): Promise<void>
}
