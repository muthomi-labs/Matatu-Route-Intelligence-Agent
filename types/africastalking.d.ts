declare module 'africastalking' {
  interface AfricasTalkingConfig {
    apiKey: string
    username: string
  }

  interface SmsSendOptions {
    to: string[]
    message: string
    from: string
  }

  interface SmsModule {
    send(options: SmsSendOptions): Promise<unknown>
  }

  interface AfricasTalkingClient {
    SMS: SmsModule
  }

  function AfricasTalking(config: AfricasTalkingConfig): AfricasTalkingClient
  export = AfricasTalking
}
