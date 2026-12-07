<script setup lang="ts">
import { computed } from 'vue';
import { sheets, type MapSheet } from './maps';
import { footpathD, tokyoAreas } from './tokyo-areas';

const props = withDefaults(defineProps<{
  sheet: MapSheet;
  theme?: 'dark' | 'day';
  showBuildings?: boolean;
  streets?: boolean;
  detail?: boolean;
}>(), {
  theme: 'dark',
  showBuildings: true,
  streets: false,
  detail: false,
});

const areas = computed(() => props.sheet === sheets.tokyo ? tokyoAreas : []);
const palette = computed(() => props.theme === 'day' ? {
  land: '#f3f4f6', landStroke: '#cbd5e1',
  pavement: '#e8eaed', subblock: '#eaedef',
  green: '#ceead6', greenStroke: '#a8dab5',
  water: '#aadaff', waterStroke: '#7fbfff',
  runway: '#dadce0',
  roadCase: '#dadce0', minor: '#ffffff', road: '#ffffff', major: '#feefc3', highway: '#fdd663',
  rail: '#9aa0a6', trail: '#81c995',
  block: '#e1e4e8', blockStroke: '#cfd4dc',
  landmark: '#d2dce8', landmarkStroke: '#9cb3ce',
  school: '#cee4d4', schoolEdge: '#5a9171', park: '#b9dbbd', parkEdge: '#82b395',
  walk: '#eff6e8', court: '#92bc9f', campusBuilding: '#f6eed8', campusBuildingEdge: '#a9a183', route: '#23845e',
} : {
  land: '#2a384a', landStroke: '#3d5168',
  pavement: '#314155', subblock: '#334459',
  green: '#0e5a45', greenStroke: '#157056',
  water: '#172636', waterStroke: '#243c56',
  runway: '#1e2835',
  roadCase: '#121922', minor: '#212d3b', road: '#1c2532', major: '#18202c', highway: '#1f2b3a',
  rail: '#3b526b', trail: '#3b766c',
  block: '#46586f', blockStroke: '#556b86',
  landmark: '#516885', landmarkStroke: '#7391b5',
  school: '#254c43', schoolEdge: '#78b6a0', park: '#224438', parkEdge: '#569782',
  walk: '#527c69', court: '#3e745c', campusBuilding: '#73816b', campusBuildingEdge: '#a9b395', route: '#7ddabb',
});
</script>
<template>
  <g aria-hidden="true">
    <path v-if="sheet.layers.land" :d="sheet.layers.land" :fill="palette.land" :stroke="palette.landStroke" stroke-width="0.9" vector-effect="non-scaling-stroke"/>
    <path v-if="sheet.layers.pavement" :d="sheet.layers.pavement" :fill="palette.pavement"/>
    <path v-if="sheet.layers.subblock" :d="sheet.layers.subblock" :fill="palette.subblock"/>
    <path v-if="sheet.layers.green" :d="sheet.layers.green" :fill="palette.green" :stroke="palette.greenStroke" stroke-width="0.7" vector-effect="non-scaling-stroke"/>
    <path v-if="sheet.layers.water" :d="sheet.layers.water" :fill="palette.water" :stroke="palette.waterStroke" stroke-width="0.9" vector-effect="non-scaling-stroke"/>
    <path v-if="sheet.layers.runway" :d="sheet.layers.runway" :fill="palette.runway" :stroke="palette.blockStroke" stroke-width="0.8" vector-effect="non-scaling-stroke"/>

    <path v-for="area in areas.filter(a => a.id === 'hoshimigaoka')" :key="area.id" :data-map-area="area.id" :d="area.boundary"
          :fill="area.kind === 'school' ? palette.school : palette.park"
          :stroke="area.kind === 'school' ? palette.schoolEdge : palette.parkEdge"
          stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>

    <!-- Google Maps Double-Cased Street Network -->
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path v-if="sheet.layers.minor" :d="sheet.layers.minor" :stroke="palette.roadCase" stroke-width="2.6" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.road" :d="sheet.layers.road" :stroke="palette.roadCase" stroke-width="4.4" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.major" :d="sheet.layers.major" :stroke="palette.roadCase" stroke-width="6.6" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.highway" :d="sheet.layers.highway" :stroke="palette.roadCase" stroke-width="8.4" vector-effect="non-scaling-stroke"/>

      <path v-if="sheet.layers.minor" :d="sheet.layers.minor" :stroke="palette.minor" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.road" :d="sheet.layers.road" :stroke="palette.road" stroke-width="3.0" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.major" :d="sheet.layers.major" :stroke="palette.major" stroke-width="4.8" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.highway" :d="sheet.layers.highway" :stroke="palette.highway" stroke-width="6.4" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.rail" :d="sheet.layers.rail" :stroke="palette.rail" stroke-width="2.0" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.trail" :d="sheet.layers.trail" :stroke="palette.trail" stroke-width="1.6" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
    </g>

    <!-- Building Footprints & Landmarks -->
    <template v-if="showBuildings">
      <path v-if="sheet.layers.block" :d="sheet.layers.block" :fill="palette.block" :stroke="palette.blockStroke" stroke-width="0.65" vector-effect="non-scaling-stroke"/>
      <path v-if="sheet.layers.landmark" :d="sheet.layers.landmark" :fill="palette.landmark" :stroke="palette.landmarkStroke" stroke-width="1.05" vector-effect="non-scaling-stroke"/>
    </template>

    <path v-for="area in areas.filter(a => a.id !== 'hoshimigaoka')" :key="area.id" :data-map-area="area.id" :d="area.boundary"
          :fill="area.kind === 'school' ? palette.school : palette.park"
          :stroke="area.kind === 'school' ? palette.schoolEdge : palette.parkEdge"
          stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    <template v-if="detail">
      <g v-for="area in areas" :key="area.id" :data-map-area-detail="area.id">
        <path v-if="area.walk" :d="area.walk" fill="none" :stroke="palette.walk" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>
        <path v-if="area.surface" :d="area.surface" :fill="palette.walk"/>
        <path v-if="area.garden" :d="area.garden" fill-rule="evenodd" :fill="palette.park" :stroke="palette.parkEdge" stroke-width="0.55" vector-effect="non-scaling-stroke"/>
        <path v-if="area.sport" :d="area.sport" :fill="palette.court" :stroke="palette.walk" stroke-width="0.72" vector-effect="non-scaling-stroke"/>
        <path v-if="area.water" :d="area.water" :fill="palette.water" :stroke="palette.waterStroke" stroke-width="0.55"/>
        <path v-if="showBuildings && area.buildings" :d="area.buildings" :fill="palette.campusBuilding" :stroke="palette.campusBuildingEdge" stroke-width="0.75" vector-effect="non-scaling-stroke"/>
      </g>
    </template>
    <path v-if="streets && areas.length" data-map-campus-footpath :d="footpathD"
          fill="none" :stroke="palette.route" stroke-width="1.65" stroke-dasharray="3 3"
          stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </g>
</template>
