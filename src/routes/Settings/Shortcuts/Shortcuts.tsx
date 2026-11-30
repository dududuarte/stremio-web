import React, { useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { useShortcuts } from 'stremio/common';
import { PRIMARY_MODIFIER } from 'stremio/common/Shortcuts/keyboard';
import useToast from 'stremio/common/Toast/useToast';
import { Button } from 'stremio/components';
import Keys from 'stremio/components/ShortcutsGroup/Combos/Keys';
import { Group, Row, RowButton } from '../components';
import styles from './Shortcuts.less';

type Recording = {
    name: string,
    combo: number,
} | null;

const normalizeRecordedKey = (key: string) => ({
    ' ': 'Space',
    Esc: 'Escape',
}[key] ?? (key.length === 1 ? key.toUpperCase() : key));

const Shortcuts = () => {
    const { t } = useTranslation();
    const toast = useToast();
    const { grouped, updateCombo, resetShortcut, resetAll } = useShortcuts();
    const [recording, setRecording] = useState<Recording>(null);

    const onKeyDown = useCallback((event: KeyboardEvent) => {
        if (!recording) return;
        event.preventDefault();
        event.stopPropagation();

        if (event.key === 'Escape') {
            setRecording(null);
            return;
        }
        if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return;

        const keys: string[] = [];
        if (event.ctrlKey) keys.push(PRIMARY_MODIFIER === 'Ctrl' ? 'Mod' : 'Ctrl');
        if (event.altKey) keys.push('Alt');
        if (event.metaKey) keys.push('Mod');
        if (event.shiftKey) keys.push('Shift');
        const normalized = normalizeRecordedKey(event.key);
        if (!normalized || ['Control', 'Shift', 'Alt', 'Meta'].includes(normalized)) return;
        keys.push(normalized);

        const updated = updateCombo(recording.name, recording.combo, keys);
        if (!updated) {
            toast.show({
                type: 'error',
                title: t('SETTINGS_SHORTCUT_DUPLICATE'),
                timeout: 4000,
            });
        }
        setRecording(null);
    }, [recording, updateCombo, toast, t]);

    useEffect(() => {
        if (!recording) return undefined;
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [recording, onKeyDown]);

    return (
        <React.Fragment>
            <div className={styles['toolbar']}>
                <span className={styles['hint']}>{t('SETTINGS_SHORTCUT_HINT')}</span>
                <RowButton label={t('SETTINGS_SHORTCUT_RESET_ALL')} onClick={resetAll} />
            </div>
            {
                grouped.map(({ name, label, shortcuts }) => (
                    <Group key={name} title={t(label)}>
                        {
                            shortcuts.map((shortcut) => (
                                <Row key={shortcut.name} rowId={shortcut.name} label={t(shortcut.label)} variant={'keys'}>
                                    <div className={styles['bindings']}>
                                        {
                                            shortcut.combos.map((combo, index) => {
                                                const active = recording?.name === shortcut.name && recording.combo === index;
                                                return (
                                                    <div className={styles['binding']} key={`${shortcut.name}-${index}`}>
                                                        <Button
                                                            className={classNames(styles['key'], { [styles['recording']]: active })}
                                                            onClick={() => setRecording({ name: shortcut.name, combo: index })}
                                                        >
                                                            <Keys keys={active ? [t('SETTINGS_SHORTCUT_PRESS_KEY')] : combo.length > 0 ? combo : ['-']} />
                                                        </Button>
                                                        {
                                                            combo.length > 0 &&
                                                                <Button
                                                                    className={styles['remove']}
                                                                    title={t('SETTINGS_SHORTCUT_REMOVE')}
                                                                    onClick={() => updateCombo(shortcut.name, index, [])}
                                                                >
                                                                    x
                                                                </Button>
                                                        }
                                                    </div>
                                                );
                                            })
                                        }
                                        <Button className={styles['reset']} onClick={() => resetShortcut(shortcut.name)}>
                                            {t('SETTINGS_SHORTCUT_RESET')}
                                        </Button>
                                    </div>
                                </Row>
                            ))
                        }
                    </Group>
                ))
            }
        </React.Fragment>
    );
};

export default Shortcuts;
