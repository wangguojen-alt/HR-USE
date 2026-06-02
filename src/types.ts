/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Template {
  style: string;
  keep: string;
  end: string;
}

export interface Scenario {
  name: string;
  iconName: string; // Corresponding Lucide icon name
  templates: Template[];
}

export interface ScenarioDatabase {
  [key: string]: Scenario;
}
