import type { Easing } from "motion/react";

export type VariantsType = {
	durationIn?: number;
	durationOut?: number;
	easeIn?: Easing | Easing[];
	easeOut?: Easing | Easing[];
	distance?: number;
};

export type TranHoverType = {
	duration?: number;
	ease?: Easing | Easing[];
};
export type TranEnterType = {
	durationIn?: number;
	easeIn?: Easing | Easing[];
};
export type TranExitType = {
	durationOut?: number;
	easeOut?: Easing | Easing[];
};

export type BackgroundType = {
	duration?: number;
	ease?: Easing | Easing[];
	colors?: string[];
};
