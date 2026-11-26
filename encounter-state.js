import { priorities, encounterQuestions } from './cases.js';

export const vitalControls = [
  { action: 'pressure', label: 'Pressão arterial', index: 0 },
  { action: 'heart', label: 'Frequência cardíaca', index: 1 },
  { action: 'respiration', label: 'Frequência respiratória', index: 2 },
  { action: 'oxygen', label: 'Saturação de O₂', index: 3 },
  { action: 'temperature', label: 'Temperatura', index: 4 },
];

export class EncounterState {
  #patients;
  #records = [];
  #index = 0;
  #pending = null;

  constructor(patients) {
    this.#patients = patients;
    this.restart();
  }

  get active() { return this.recordAt(this.#index); }
  get pending() { return this.#pending; }
  get visited() { return this.#records.length; }
  get results() {
    return this.#records.filter(record => record.decision).map(record => ({
      name: this.#patients[record.index].name,
      choice: record.decision,
      correct: record.decision === this.#patients[record.index].priority,
    }));
  }

  recordAt(index) {
    const record = this.#records[index];
    if (!record) return null;
    return { ...record, asked: [...record.asked], measurements: { ...record.measurements } };
  }

  #visit() {
    if (this.#patients[this.#index]) {
      this.#records.push({ index: this.#index, asked: [], measurements: {}, observation: '', decision: null });
    }
  }

  ask(question) {
    const record = this.#records[this.#index];
    if (!record || record.decision || record.asked.includes(question) || !encounterQuestions(this.#patients[this.#index], record.asked).some(([key]) => key === question)) return false;
    record.asked.push(question);
    return true;
  }

  observe() {
    const record = this.#records[this.#index];
    if (!record || record.decision || record.observation) return false;
    record.observation = this.#patients[this.#index].observation;
    return true;
  }

  beginMeasurement(action) {
    const record = this.#records[this.#index];
    if (!record || record.decision || this.#pending || Object.hasOwn(record.measurements, action) ||
        !vitalControls.some(vital => vital.action === action)) return null;
    this.#pending = Object.freeze({ action });
    return this.#pending;
  }

  finishMeasurement(pending) {
    if (!pending || pending !== this.#pending) return false;
    const { action } = pending;
    const { index } = vitalControls.find(vital => vital.action === action);
    this.#records[this.#index].measurements[action] = this.#patients[this.#index].vitals[index];
    this.#pending = null;
    return true;
  }

  decide(choice) {
    const record = this.#records[this.#index];
    if (!record || record.decision || !priorities.some(priority => priority.id === choice)) return false;
    record.decision = choice;
    this.#pending = null;
    return true;
  }

  advance() {
    if (!this.#records[this.#index]?.decision) return false;
    this.#index++;
    this.#pending = null;
    this.#visit();
    return true;
  }

  restart() {
    this.#records = [];
    this.#index = 0;
    this.#pending = null;
    this.#visit();
  }
}
