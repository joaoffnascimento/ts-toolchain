export interface IText {
  readonly en: string;
  readonly pt: string;
}

export type IName = string | IText;

export interface IPain {
  readonly id: string;
  readonly title: IText;
  readonly description: IText;
  readonly solvedBy: ReadonlyArray<string>;
  readonly proof: IText;
  readonly evidence: ReadonlyArray<string>;
}

export interface ITechnology {
  readonly id: string;
  readonly name: IName;
  /** Empty for what the platform ships and for practices. */
  readonly version: string;
  readonly platform?: 'browser' | 'node' | undefined;
  readonly practice?: true | undefined;
  readonly category: string;
  readonly layer: string;
  readonly role: IText;
  readonly pain: IText;
  readonly why: IText;
  readonly tradeoff: IText;
  readonly alternatives: ReadonlyArray<{ readonly name: IName; readonly reason: IText }>;
  readonly evidence: ReadonlyArray<string>;
  readonly adrs: ReadonlyArray<string>;
}

export interface IFlowStep {
  readonly layer: string;
  readonly text: IText;
  readonly technologies: ReadonlyArray<string>;
}

export interface IFlow {
  readonly id: string;
  readonly title: IText;
  readonly steps: ReadonlyArray<IFlowStep>;
}

export interface IDecision {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly file: string;
}

export interface IPageData {
  readonly project: { readonly name: string; readonly promise: IText; readonly accent: string };
  readonly pains: ReadonlyArray<IPain>;
  readonly technologies: ReadonlyArray<ITechnology>;
  readonly flows: ReadonlyArray<IFlow>;
  readonly decisions: ReadonlyArray<IDecision>;
}
