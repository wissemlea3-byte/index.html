import type { PhenomenonId } from './bookContent';

export interface DiagramPin {
  text: string;
  xPct: number; // 0..100 from left
  yPct: number; // 0..100 from top
  color: 'amber' | 'sky' | 'rose' | 'emerald';
}

export interface PhenomenonMediaMeta {
  imageSrc: string;
  alt: string;
  motionType:
    | 'waves'
    | 'tsunami'
    | 'fault'
    | 'folds'
    | 'drift'
    | 'ridge'
    | 'convection'
    | 'plates'
    | 'subduction'
    | 'volcano'
    | 'himalayas'
    | 'andes';
  pins: DiagramPin[];
}

export const PHENOMENON_MEDIA: Record<PhenomenonId, PhenomenonMediaMeta> = {
  'earthquake-waves': {
    imageSrc: '/src/assets/images/geo_earthquake_waves_1795357014534.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لزلزال يوضح البؤرة والأمواج الزلزالية والمركز السطحي وجهاز السيسموغراف',
    motionType: 'waves',
    pins: [
      { text: 'المركز السطحي', xPct: 48, yPct: 24, color: 'amber' },
      { text: 'البؤرة', xPct: 44, yPct: 68, color: 'rose' },
      { text: 'السيسموغراف', xPct: 82, yPct: 54, color: 'emerald' },
    ],
  },
  'tsunami-effects': {
    imageSrc: '/src/assets/images/geo_tsunami_effects_1795357013364.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لموجة تسونامي ناتجة عن زلزال بحري وتأثيرها على المباني والطرق',
    motionType: 'tsunami',
    pins: [
      { text: 'موجة تسونامي', xPct: 36, yPct: 32, color: 'sky' },
      { text: 'فالق بحري', xPct: 28, yPct: 72, color: 'rose' },
      { text: 'مبنى مقاوم', xPct: 83, yPct: 28, color: 'emerald' },
    ],
  },
  'fault-rupture': {
    imageSrc: '/src/assets/images/geo_fault_rupture_1795357014325.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لانكسار الطبقات الصخرية الصلبة وتشكل الفالق مع الإزاحة',
    motionType: 'fault',
    pins: [
      { text: 'إزاحة الطبقات', xPct: 46, yPct: 24, color: 'amber' },
      { text: 'مستوى الفالق', xPct: 54, yPct: 56, color: 'rose' },
    ],
  },
  'rock-folds': {
    imageSrc: '/src/assets/images/geo_rock_folds_1795357014363.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لالتواء الصخور الرسوبية المرنة وتشكل الطيات المحدبة والمقعرة',
    motionType: 'folds',
    pins: [
      { text: 'طية محدبة', xPct: 62, yPct: 32, color: 'emerald' },
      { text: 'طية مقعرة', xPct: 51, yPct: 56, color: 'sky' },
      { text: 'صخور مرنة', xPct: 24, yPct: 62, color: 'amber' },
    ],
  },
  'continental-drift': {
    imageSrc: '/src/assets/images/geo_continental_drift_1795357013224.jpg',
    alt: 'مجسم ثلاثي الأبعاد للكرة الأرضية يوضح زحزحة القارات وتطابق سواحل إفريقيا وأمريكا الجنوبية والمستحاثات',
    motionType: 'drift',
    pins: [
      { text: 'أمريكا الجنوبية', xPct: 29, yPct: 44, color: 'emerald' },
      { text: 'ظهرة المحيط', xPct: 57, yPct: 54, color: 'rose' },
      { text: 'إفريقيا', xPct: 77, yPct: 34, color: 'amber' },
    ],
  },
  'ocean-ridge': {
    imageSrc: '/src/assets/images/geo_ocean_ridge_1795357014222.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي للظهرة المحيطية وتدفق الحمم البازلتية من الريفت وتوسع قاع المحيط',
    motionType: 'ridge',
    pins: [
      { text: 'ريفت الظهرة', xPct: 52, yPct: 44, color: 'rose' },
      { text: 'صعود الماغما', xPct: 41, yPct: 72, color: 'amber' },
      { text: 'توسع القاع', xPct: 22, yPct: 42, color: 'sky' },
    ],
  },
  'convection-currents': {
    imageSrc: '/src/assets/images/geo_convection_currents_1795357013296.jpg',
    alt: 'مجسم ثلاثي الأبعاد لتيارات الحمل الحراري الدورانية داخل الرداء الماغماتي وحركة الصفائح التكتونية',
    motionType: 'convection',
    pins: [
      { text: 'صعود الماغما', xPct: 50, yPct: 36, color: 'rose' },
      { text: 'تيار حمل حراري', xPct: 68, yPct: 58, color: 'amber' },
      { text: 'منطقة انضغاط', xPct: 86, yPct: 34, color: 'sky' },
    ],
  },
  'plate-types': {
    imageSrc: '/src/assets/images/geo_plate_types_1795357013328.jpg',
    alt: 'مجسم ثلاثي الأبعاد مقارن لأنواع صفائح القشرة الأرضية الثلاثة: المحيطية والقارية والمحيطية القارية',
    motionType: 'plates',
    pins: [
      { text: 'محيطية', xPct: 22, yPct: 26, color: 'sky' },
      { text: 'قارية', xPct: 50, yPct: 20, color: 'amber' },
      { text: 'محيطية-قارية', xPct: 79, yPct: 28, color: 'emerald' },
    ],
  },
  'subduction-zone': {
    imageSrc: '/src/assets/images/geo_subduction_zone_1795357013647.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لظاهرة الغوص وانزلاق القشرة المحيطية تحت القارية وتشكل الخندق والبركان',
    motionType: 'subduction',
    pins: [
      { text: 'خندق محيطي', xPct: 52, yPct: 46, color: 'sky' },
      { text: 'قشرة غائصة', xPct: 62, yPct: 67, color: 'amber' },
      { text: 'بركان انفجاري', xPct: 77, yPct: 24, color: 'rose' },
    ],
  },
  'volcano-comparison': {
    imageSrc: '/src/assets/images/geo_volcano_comparison_1795357012436.jpg',
    alt: 'مجسم ثلاثي الأبعاد مقارن بين البركان الطفحي ذي الحمم السائلة والبركان الانفجاري ذي الرماد والقنابل',
    motionType: 'volcano',
    pins: [
      { text: 'بركان طفحي', xPct: 28, yPct: 28, color: 'amber' },
      { text: 'بركان انفجاري', xPct: 74, yPct: 24, color: 'rose' },
      { text: 'غرفة ماغماتية', xPct: 72, yPct: 74, color: 'rose' },
    ],
  },
  'himalayas-collision': {
    imageSrc: '/src/assets/images/geo_himalayas_collision_1795357014150.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لتشكل جبال الهيمالايا نتيجة تصادم القارة الهندية مع القارة الآسيوية',
    motionType: 'himalayas',
    pins: [
      { text: 'جبال الهيمالايا', xPct: 48, yPct: 24, color: 'sky' },
      { text: 'صفيحة الهند', xPct: 18, yPct: 52, color: 'amber' },
      { text: 'صفيحة آسيا', xPct: 78, yPct: 52, color: 'emerald' },
    ],
  },
  'andes-mountains': {
    imageSrc: '/src/assets/images/geo_andes_mountains_1795357013073.jpg',
    alt: 'مجسم ثلاثي الأبعاد واقعي لتشكل جبال الأنديز البركانية بغوص صفيحة نازكا تحت أمريكا الجنوبية',
    motionType: 'andes',
    pins: [
      { text: 'صفيحة نازكا', xPct: 26, yPct: 50, color: 'sky' },
      { text: 'جبال الأنديز', xPct: 56, yPct: 24, color: 'amber' },
      { text: 'صعود الماغما', xPct: 70, yPct: 56, color: 'rose' },
    ],
  },
};
