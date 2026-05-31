export type TemplateVars = Record<string, string | number | boolean | undefined>;

export function renderTemplate(input: string, vars: TemplateVars): string {
  return input.replace(/\{([a-zA-Z0-9_.-]+)\}/g, (_match, key: string) => {
    const value = vars[key];
    return value === undefined ? "" : String(value);
  });
}

export function renderTemplateList(inputs: string[], vars: TemplateVars): string[] {
  return inputs.map((input) => renderTemplate(input, vars));
}
