// Formulaire de tâche, partagé par « Nouvelle tâche » et « Modifier ».
//   <TaskForm initial={task} submitTitle="Enregistrer" onSubmit={async (body) => …} />
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import TextField from '../../components/TextField';
import { ErrorState } from '../../components/States';
import { fieldErrors } from '../auth/fieldErrors';
import { useApi, useFetch } from '../../services/useApi';
import { colors, space, type } from '../../theme/tokens';
import { localDay } from './format';

const PRIORITIES = [['low', 'Basse'], ['normal', 'Normale'], ['high', 'Haute']];
const QUICK_DUE = [[null, 'Aucune'], [0, "Aujourd'hui"], [1, 'Demain'], [7, 'Dans une semaine']];

export default function TaskForm({ initial, submitTitle, onSubmit, onCancel, isSubtask = false }) {
  const call = useApi();
  const projects = useFetch('/projects');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [dueOn, setDueOn] = useState(initial?.dueOn ?? '');
  const [priority, setPriority] = useState(initial?.priority ?? 'normal');
  const [projectId, setProjectId] = useState(initial?.project?.id ?? null);
  const [newProject, setNewProject] = useState(null); // null = champ fermé
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function addProject() {
    setError(null);
    try {
      const { project } = await call('/projects', { method: 'POST', body: { name: newProject } });
      await projects.reload();
      setProjectId(project.id);
      setNewProject(null);
    } catch (e) {
      setError(e);
    }
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        title,
        notes: notes.trim() ? notes : null,
        dueOn: dueOn || null,
        priority,
        ...(isSubtask ? {} : { projectId }),
      });
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const errs = fieldErrors(error);
  return (
    <>
      <TextField label="Titre" value={title} onChangeText={setTitle} error={errs.title} placeholder="Ex. Renouveler le passeport" />
      <TextField label="Notes (facultatif)" value={notes} onChangeText={setNotes} error={errs.notes} multiline />

      <Text style={styles.label}>Échéance</Text>
      <View style={styles.wrap}>
        {QUICK_DUE.map(([offset, label]) => {
          const value = offset === null ? '' : localDay(offset);
          return <Chip key={label} label={label} selected={dueOn === value} onPress={() => setDueOn(value)} />;
        })}
      </View>
      <TextField label="Ou une date précise (AAAA-MM-JJ)" value={dueOn} onChangeText={setDueOn}
        error={errs.dueOn} placeholder="2026-12-24" keyboardType="numbers-and-punctuation" maxLength={10} />

      <Text style={styles.label}>Priorité</Text>
      <View style={styles.wrap}>
        {PRIORITIES.map(([k, l]) => <Chip key={k} label={l} selected={priority === k} onPress={() => setPriority(k)} />)}
      </View>

      {!isSubtask ? (
        <>
          <Text style={styles.label}>Projet</Text>
          <View style={styles.wrap}>
            <Chip label="Aucun" selected={projectId === null} onPress={() => setProjectId(null)} />
            {projects.data?.projects.map((p) => (
              <Chip key={p.id} label={p.name} selected={projectId === p.id} onPress={() => setProjectId(p.id)} />
            ))}
            {newProject === null ? <Chip label="+ Nouveau projet" onPress={() => setNewProject('')} /> : null}
          </View>
          {newProject !== null ? (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <TextField label="Nom du projet" value={newProject} onChangeText={setNewProject} error={errs.name} />
              </View>
              <Button title="Ajouter" variant="secondary" onPress={addProject} disabled={!newProject.trim()} />
            </View>
          ) : null}
        </>
      ) : (
        <Text style={styles.small}>Une sous-tâche suit le projet de sa tâche principale.</Text>
      )}

      {error && !error.details ? <ErrorState message={error.message} /> : null}
      <Button title={submitTitle} onPress={submit} loading={busy} disabled={!title.trim()} />
      <Button title="Annuler" variant="ghost" onPress={onCancel} />
    </>
  );
}

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.muted, marginTop: space.sm },
  small: { ...type.small, color: colors.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
});
