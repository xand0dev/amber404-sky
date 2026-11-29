// Issue #208: щільність пікселів для canvas-шарів карти — не більше 2. На телефонах DPR 3 дає у 2,25 раза більше пікселів
// на кожному з 5–6 повноекранних шарів, а різниці для погодного поля, кордонів і тайлів на око немає.
export const MAX_CANVAS_DPR = 2;
export const canvasDpr = (): number => Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, MAX_CANVAS_DPR);
