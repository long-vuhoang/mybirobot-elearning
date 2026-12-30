/** Phần của môi trường Cloudflare dùng ở đây. Khai báo tay, vì gói kiểu chính thức đè lên kiểu của trình duyệt và Node trong cả kho. */
declare module 'cloudflare:workers' {
  export class DurableObject<Env = unknown> { constructor(ctx: object, env: Env); protected ctx: object; protected env: Env }
}
