declare const process: any;

declare module "node:fs/promises" {
  export function access(path: any, mode?: any): Promise<void>;
  export function appendFile(path: any, data: any, options?: any): Promise<void>;
  export function copyFile(src: any, dest: any, mode?: any): Promise<void>;
  export function mkdir(path: any, options?: any): Promise<any>;
  export function open(path: any, flags?: any, mode?: any): Promise<any>;
  export function readFile(path: any, options?: any): Promise<any>;
  export function readdir(path: any, options?: any): Promise<any[]>;
  export function rename(oldPath: any, newPath: any): Promise<void>;
  export function rm(path: any, options?: any): Promise<void>;
  export function writeFile(path: any, data: any, options?: any): Promise<void>;
}

declare module "node:fs" {
  export function existsSync(path: any): boolean;
}

declare module "node:path" {
  export function basename(path: string, suffix?: string): string;
  export function dirname(path: string): string;
  export function isAbsolute(path: string): boolean;
  export function join(...paths: string[]): string;
  export function resolve(...paths: string[]): string;
}

declare module "node:child_process" {
  export function spawn(command: string, args?: any, options?: any): any;
}

declare module "node:net" {
  export function createServer(...args: any[]): any;
}

declare module "node:http" {
  export function createServer(...args: any[]): any;
}

declare module "node:crypto" {
  export function randomUUID(): string;
}

declare module "node:os" {
  export function tmpdir(): string;
}

declare module "node:url" {
  export function pathToFileURL(path: string): URL;
}
