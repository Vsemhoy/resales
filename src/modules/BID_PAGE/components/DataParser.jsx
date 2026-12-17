import React, { useEffect, useMemo, useRef, useState } from "react";
import TextArea from "antd/es/input/TextArea";
import { Button, Modal, Select, Space, Table, Tooltip } from "antd";
import { PlusOutlined } from "@ant-design/icons";

const RECOGNITION_METHODS = {
    FROM_TEXT: 'from-text',
    FROM_TABLE: 'from-table',
};

const DataParser = ({
    openModal,
    closeModal,
    addParseModels,
    addSingleParseModel,
    models,
    specificationModels,
}) => {
    const [value, setValue] = useState("");
    const gutterRef = useRef(null);
    const lineCount = value.split('\n').length;
    const lineNumbers = useMemo(
        () => Array.from({ length: lineCount }, (_, index) => index + 1).join('\n'),
        [lineCount],
    );
    const [result, setResult] = useState(null);
    const [recognitionMethod, setRecognitionMethod] = useState(RECOGNITION_METHODS.FROM_TEXT);
    const specificationModelIds = useMemo(
        () => new Set((specificationModels ?? []).map((model) => Number(model.model_id))),
        [specificationModels],
    );

    const translitHomoglyphs = (str) => {
        const replace_alphabet = {
            'а': 'a', 'А': 'A',
            'в': 'b', 'В': 'B',
            'с': 'c', 'С': 'C',
            'д': 'd', 'Д': 'D',
            'е': 'e', 'Е': 'E',
            'н': 'h', 'Н': 'H',
            'к': 'k', 'К': 'K',
            'м': 'm', 'М': 'M',
            'о': 'o', 'О': 'O',
            'р': 'p', 'Р': 'P',
            'т': 't', 'Т': 'T',
            'х': 'x', 'Х': 'X',
            'у': 'y', 'У': 'Y',
            'ё': 'e', 'Ё': 'E',
        };

        return str.replace(/[авсдеhкмопртхуёАВСДЕHКМОПРТХУЁ]/g, char => replace_alphabet[char] || char);
    };

    const normalizeModelName = (name) => translitHomoglyphs(
        name.toString().replace(/&(?:#x20|nbsp);/giu, ' ').replace(/\s+/g, '').toLowerCase(),
    );

    const isOutdatedModel = (model) => Number(model?.type_model) === 2;

    // Индекс хранит и точные ключи, и список для поиска модели внутри строки с количеством.
    const modelIndex = useMemo(() => {
        const exact = new Map();
        const searchable = [];

        (models ?? []).forEach((model) => {
            // API: type_model 0 — актуальная, 1 — архивная, 2 — устаревшая.
            // Устаревшие позиции остаются в общем справочнике, но не должны
            // автоматически подбираться при разборе сырых данных.
            if (!model.name || isOutdatedModel(model)) return;
            const key = normalizeModelName(model.name);
            if (!key || /^\d+$/u.test(key)) return;
            exact.set(key, model);
            searchable.push({ key, model });
        });

        searchable.sort((a, b) => b.key.length - a.key.length);
        return { exact, searchable, matches: new Map() };
    }, [models]);

    // Поиск модели по названию
    const getModelName = (name) => {
        if (!models || models.length === 0) return null;

        if (!isNaN(name) && name !== '') {
            return null;
        }

        name = name.toString().trim();
        if (name.length <= 1) return null;

        return modelIndex.exact.get(normalizeModelName(name)) ?? null;
    };

    const getModelFromLine = (line) => {
        const normalizedLine = normalizeModelName(line);
        const exactModel = modelIndex.exact.get(normalizedLine);
        if (exactModel) return exactModel;

        const input = translitHomoglyphs(line.toLowerCase());
        const compact = input.replace(/\s+/gu, '');
        return modelIndex.searchable.find(({ key }) => {
            if (!compact.includes(key)) return false;
            const pattern = [...key].map((char) => char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
            // Не принимать часть другого артикула за точное совпадение.
            return new RegExp(`(?:^|[^a-zа-яё0-9-])${pattern}(?=$|[^a-zа-яё0-9-])`, 'iu')
                .test(input);
        })?.model ?? null;
    };

    const getClosestModel = (line) => {
        const candidates = line.match(/[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё0-9_/-]*/gu) ?? [];
        let closest = null;
        let bestScore = Infinity;
        candidates.forEach((candidate) => {
            const input = normalizeModelName(candidate);
            if (input.length < 3 || !/\d/u.test(input)) return;
            modelIndex.searchable.forEach(({ key, model }) => {
                // Отсутствующий суффикс исполнения — предполагаемое совпадение,
                // даже когда он длиннее допустимого количества опечаток.
                const baseKey = key.replace(/(?:\([^()]+\))+$/u, '');
                if (baseKey !== key && input === baseKey) {
                    if (bestScore > 0) {
                        closest = model;
                        bestScore = 0;
                    }
                    return;
                }
                const limit = input.length >= 7 ? 2 : 1;
                if (Math.abs(key.length - input.length) > limit) return;
                let previous = Array.from({ length: key.length + 1 }, (_, index) => index);
                for (let i = 1; i <= input.length; i += 1) {
                    const current = [i];
                    for (let j = 1; j <= key.length; j += 1) {
                        current[j] = Math.min(current[j - 1] + 1, previous[j] + 1,
                            previous[j - 1] + (input[i - 1] === key[j - 1] ? 0 : 1));
                    }
                    previous = current;
                }
                const distance = previous[key.length];
                const score = distance / Math.max(input.length, key.length);
                if (distance <= limit && score <= 0.3 && score < bestScore) {
                    closest = model;
                    bestScore = score;
                }
            });
        });
        return closest;
    };

    function generateUUID() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }

        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    const splitModelAndCount = (line) => {
        const countPatterns = [
            /(?:^|\s)(\d+)[,.]0+\s*$/u,
            /(?:шт\.?|штук(?:а|и)?|ед\.?|pcs?\.?)\s*[:=]?\s*(\d+)\b/iu,
            /(?:^|\s)(\d+)\s*(?:шт\.?|штук(?:а|и)?|ед\.?|pcs?\.?)(?=\s|$|[,;:)])/iu,
            // Множитель должен быть отдельным от артикула: RH-X011 — это модель.
            /(?:^|\s)(?:x|х|\*)\s*(\d+)\b/iu,
            /(?:^|\s)(\d+)\s*(?:x|х|\*)(?=\s|$)/iu,
            /(?:^|\s)(\d+)\s*$/u,
        ];

        // Удаляем из наименования только тот фрагмент, из которого взяли количество.
        // Цифры в самом артикуле (например, SWS-03) сохраняются.
        for (const pattern of countPatterns) {
            const match = line.match(pattern);
            if (match) return {
                name: `${line.slice(0, match.index)} ${line.slice(match.index + match[0].length)}`.trim(),
                count: parseInt(match[1], 10),
            };
        }

        return { name: line.trim(), count: 1 };
    };

    // Парсим строку
    const findModel = (line, index, forcedCount = null) => {
        const cleaned = line.trim().replace(/[^A-Za-zА-Яа-я0-9Ёё_\-*\(\),.]/g, " ");

        if (!line.trim()) return null;

        const parts = cleaned.split(/\s+/u);
        let match = modelIndex.matches.get(cleaned);
        if (!match) {
            const exact = getModelFromLine(cleaned);
            match = { exact, suggestion: exact ? null : getClosestModel(cleaned) };
            // Ограничиваем размер кеша при редактировании больших списков.
            if (modelIndex.matches.size >= 2000) modelIndex.matches.clear();
            modelIndex.matches.set(cleaned, match);
        }
        const { exact: matchedModel, suggestion } = match;
        const parsedLine = splitModelAndCount(line);

        const mod = {
            errorname: true,
            num: index + 1,
            name: parsedLine.name || line.trim(),
            source: line.trim(),
            matchStatus: 'unknown',
            count: forcedCount ?? parsedLine.count,
            id: 0,
            currency: 0,
        };

        if (matchedModel) {
            mod.name = matchedModel.name;
            mod.errorname = false;
            mod.id = matchedModel.id;
            mod.currency = matchedModel.currency;
            mod.matchStatus = 'exact';
            return mod;
        }

        if (suggestion) {
            return { ...mod, name: suggestion.name, id: suggestion.id,
                currency: suggestion.currency, errorname: false, matchStatus: 'suggested' };
        }

        parts.forEach((value) => {
            const model = getModelName(value);

            if (model) {
                mod.name = model.name;
                mod.errorname = false;
                mod.id = model.id;
                mod.currency = model.currency;
                mod.matchStatus = 'exact';
            } else if (!mod.name) {
                mod.name = value;
            }
        });

        return mod;
    };

    const isUnit = (line) => /^(?:шт\.?|штук(?:а|и)?|ед\.?|pcs?\.?)$/iu.test(line.trim());
    const isNumber = (line) => /^\d+(?:[,.]0+)?$/u.test(line.trim());
    const looksLikeModelCode = (line) => /[A-Za-zА-Яа-яЁё]/u.test(line) && /\d/u.test(line);

    const decodeClipboardText = (text) => text
        .replace(/&(?:#x20|nbsp);/giu, ' ')
        .replace(/&(?:#x9|#9);/giu, '\t')
        .replace(/\u00a0/gu, ' ');

    const getMeaningfulLines = (rawValue) => decodeClipboardText(rawValue)
        .replace(/<br\s*\/?\s*>/giu, '\n')
        .split(/\r\n?|\n|\u2028|\u2029/u)
        .flatMap((rawLine) => {
            const decodedLine = rawLine.trim();
            if (!decodedLine) return [];

            if (decodedLine.includes('|')) {
                return decodedLine
                    .split('|')
                    .map((cell) => cell.trim())
                    .filter((cell) => cell && !/^:?-{3,}:?$/u.test(cell));
            }

            return [decodedLine];
        })
        .filter((line) => !/^:?-{3,}:?$/u.test(line));

    const parseRawValue = (rawValue) => {
        const lines = getMeaningfulLines(rawValue);
        const parsed = [];
        let pending = [];

        const append = (line, count = null) => {
            const item = findModel(line, parsed.length, count);
            if (item) parsed.push(item);
        };

        for (let index = 0; index < lines.length; index += 1) {
            const line = lines[index];
            const nextLine = lines[index + 1];

            if (isUnit(line) && nextLine && isNumber(nextLine)) {
                const modelLine = [...pending].reverse().find((candidate) => getModelFromLine(candidate));
                // Для неизвестной модели наиболее вероятная ячейка — непосредственно перед единицей.
                const fallbackLine = pending[pending.length - 1];
                if (modelLine || fallbackLine) append(modelLine ?? fallbackLine, parseInt(nextLine, 10));
                pending = [];
                index += 1;
                continue;
            }

            if (isNumber(line)) {
                const modelLine = [...pending].reverse().find((candidate) => getModelFromLine(candidate));
                const fallbackLine = pending[pending.length - 1];
                if (modelLine || (fallbackLine && looksLikeModelCode(fallbackLine))) {
                    append(modelLine ?? fallbackLine, parseInt(line, 10));
                    pending = [];
                    continue;
                }
            }

            pending.push(line);
        }

        // Обычный формат «модель количество» без отдельной ячейки единицы.
        pending.forEach((line) => {
            append(line);
        });

        return parsed.map((item, index) => ({ ...item, num: index + 1 }));
    };

    const getNumberedTableRows = (rawValue) => {
        const physicalLines = decodeClipboardText(rawValue)
            .replace(/\r\n?|\u2028|\u2029/gu, '\n')
            .split('\n');
        const rows = [];
        let currentRow = null;

        physicalLines.forEach((physicalLine) => {
            const line = physicalLine.replace(/[ \f\v]+$/gu, '');
            const start = line.match(/^\s*(\d+)\s*[.)]?\s*(?:\t+| {2,})(.*)$/u);
            // Одиночное число с табами — это количество в разорванной ячейке,
            // а не начало новой позиции. У начала позиции справа всегда есть описание.
            const isPositionStart = start && /[A-Za-zА-Яа-яЁё]/u.test(start[2]);

            if (isPositionStart) {
                if (currentRow) rows.push(currentRow);
                currentRow = {
                    position: parseInt(start[1], 10),
                    lines: [start[2]],
                    source: line.trim(),
                };
                return;
            }

            if (currentRow && line.trim()) {
                currentRow.lines.push(line);
                currentRow.source += `\n${line.trim()}`;
            }
        });

        if (currentRow) rows.push(currentRow);
        return rows;
    };

    const parseTableValue = (rawValue) => {
        const rows = getNumberedTableRows(rawValue);
        if (rows.length === 0) {
            const lines = getMeaningfulLines(rawValue);
            const tableRows = [];
            let currentRow = [];

            lines.forEach((line) => {
                const cells = line
                    .split(/\t+/u)
                    .map((cell) => cell.replace(/\s+/gu, ' ').trim())
                    .filter(Boolean);
                if (cells.length === 0) return;

                const startsNewModel = cells.some((cell) => getModelFromLine(cell))
                    || cells.some(looksLikeModelCode);
                if (startsNewModel && currentRow.length > 0) {
                    tableRows.push(currentRow);
                    currentRow = [];
                }
                if (startsNewModel || currentRow.length > 0) currentRow.push(...cells);
            });
            if (currentRow.length > 0) tableRows.push(currentRow);

            const parsed = tableRows.map((cells, index) => {
                const unitIndex = cells.findIndex(isUnit);
                const exactModelIndex = cells.findIndex((cell) => getModelFromLine(cell));
                const modelIndexInRow = exactModelIndex >= 0
                    ? exactModelIndex
                    : cells.findIndex(looksLikeModelCode);
                const searchFrom = modelIndexInRow >= 0 ? modelIndexInRow + 1 : 1;
                const countIndex = unitIndex >= 0
                    ? cells.findIndex((cell, cellIndex) => cellIndex > unitIndex && isNumber(cell))
                    : cells.findIndex((cell, cellIndex) => cellIndex >= searchFrom && isNumber(cell));
                const nameEndIndex = unitIndex >= 0
                    ? unitIndex
                    : countIndex >= 0 ? countIndex : cells.length;
                const name = cells.slice(0, nameEndIndex).join(' ').trim();
                const count = countIndex >= 0 ? parseInt(cells[countIndex], 10) : null;

                return findModel(name, index, count);
            }).filter(Boolean);

            return parsed.map((item, index) => ({ ...item, num: index + 1 }));
        }

        return rows.map((row, index) => {
            const cells = row.lines
                .flatMap((line) => line.split(/\t+/u))
                .map((cell) => cell.replace(/\s+/gu, ' ').trim())
                .filter(Boolean);
            const unitIndex = cells.findIndex(isUnit);
            const exactModelIndex = cells.findIndex((cell) => getModelFromLine(cell));
            const modelIndexInRow = exactModelIndex >= 0
                ? exactModelIndex
                : cells.findIndex(looksLikeModelCode);
            const searchFrom = modelIndexInRow >= 0 ? modelIndexInRow + 1 : 1;
            const countIndex = unitIndex >= 0
                ? cells.findIndex((cell, cellIndex) => cellIndex > unitIndex && isNumber(cell))
                : cells.findIndex((cell, cellIndex) => cellIndex >= searchFrom && isNumber(cell));
            const nameEndIndex = unitIndex >= 0
                ? unitIndex
                : countIndex >= 0 ? countIndex : cells.length;
            const nameCells = cells.slice(0, nameEndIndex);
            const name = nameCells.join(' ').trim();
            const count = countIndex >= 0 ? parseInt(cells[countIndex], 10) : null;
            const item = findModel(name || row.source, index, count);

            return item ? { ...item, source: row.source, num: row.position } : null;
        }).filter(Boolean);
    };

    const addition = value && result ? result.rows : [];
    const pending = Boolean(value) && (
        result?.value !== value || result?.method !== recognitionMethod || result?.index !== modelIndex
    );

    useEffect(() => {
        if (!openModal || !pending) return;

        const timer = setTimeout(() => {
            const rows = recognitionMethod === RECOGNITION_METHODS.FROM_TABLE
                ? parseTableValue(value)
                : parseRawValue(value);
            rows.forEach((row, index) => {
                const previous = result?.rows[index];
                row.key = previous?.source === row.source ? previous.key : generateUUID();
            });
            setResult({ value, method: recognitionMethod, index: modelIndex, rows });
        }, 200);
        return () => clearTimeout(timer);
    }, [value, modelIndex, openModal, recognitionMethod, pending, result]);

    return (
        <Modal
            title="Анализ сырых данных"
            centered
            width={1200}
            className="data-parser-modal"
            open={openModal}
            onCancel={closeModal}
            footer={(
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <Select
                        value={recognitionMethod}
                        onChange={setRecognitionMethod}
                        placeholder="Выберите формат"
                        style={{ width: 190, textAlign: 'left' }}
                        options={[
                            { value: RECOGNITION_METHODS.FROM_TEXT, label: 'Из текста' },
                            { value: RECOGNITION_METHODS.FROM_TABLE, label: 'Из таблицы' },
                        ]}
                    />
                    <Space>
                        <Button onClick={closeModal}>Отмена</Button>
                        <Button
                            type="primary"
                            disabled={pending || !recognitionMethod || addition.length === 0}
                            onClick={() => addParseModels(addition)}
                        >
                            Заменить спецификацию
                        </Button>
                    </Space>
                </div>
            )}
        >
            <div className="dataParser__container">
                <div className="dataParser__container__text">
                    <div className="dataParser__numbers" aria-hidden="true">
                        <div ref={gutterRef}>{lineNumbers}</div>
                    </div>
                    <TextArea
                        wrap="off"
                        onScroll={(event) => {
                            gutterRef.current.style.transform = `translateY(-${event.currentTarget.scrollTop}px)`;
                        }}
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        placeholder={!recognitionMethod
                            ? "Сначала выберите формат данных внизу окна"
                            : recognitionMethod === RECOGNITION_METHODS.FROM_TABLE
                                ? "Вставьте сюда скопированные строки или ячейки таблицы"
                                : "Вставьте сюда текст: одна позиция на строку"}
                    />
                </div>
                <div className="dataParser__container__table" inert={pending} aria-busy={pending}>
                    <ResultsTable
                        addition={addition}
                        specificationModelIds={specificationModelIds}
                        addSingleParseModel={addSingleParseModel}
                    />
                </div>
            </div>
        </Modal>
    );
};

const ResultsTable = React.memo(function ResultsTable({ addition, specificationModelIds, addSingleParseModel }) {
    const columns = [
        {
            title: "№",
            dataIndex: "num",
            width: 50,
        },
        {
            title: "Наименование",
            dataIndex: "name",
            render: (name, record) => {
                const nameLabel = (
                    <span style={record.matchStatus === 'exact' ? undefined : {
                        background: record.matchStatus === 'suggested' ? '#fff7e6' : '#fff1f0',
                        color: record.matchStatus === 'suggested' ? '#ad4e00' : '#cf1322',
                        padding: '0 4px',
                    }}>{name}</span>
                );

                if (record.matchStatus === 'exact') return nameLabel;

                return (
                    <Tooltip title={record.matchStatus === 'suggested'
                        ? `Предполагаемая модель. Исходная строка: ${record.source}`
                        : 'Не распознано'}>
                        {nameLabel}
                    </Tooltip>
                );
            },
        },
        {
            title: "Количество",
            dataIndex: "count",
            width: 100,
        },
        {
            title: "",
            key: "add",
            width: 44,
            align: "center",
            render: (_, record) => {
                const isInSpecification = specificationModelIds.has(Number(record.id));
                const tooltip = !record.id
                    ? "Модель не распознана"
                    : isInSpecification
                        ? "Заменить количество в спецификации"
                        : "Добавить в спецификацию";

                return (
                    <Tooltip title={tooltip}>
                        <span>
                            <Button
                                type="text"
                                size="small"
                                icon={<PlusOutlined />}
                                disabled={!record.id}
                                style={{
                                    color: isInSpecification ? '#1677ff' : undefined,
                                    opacity: isInSpecification ? 1 : 0.4,
                                }}
                                onClick={() => addSingleParseModel(record)}
                            />
                        </span>
                    </Tooltip>
                );
            },
        },
    ];

    return (
        <Table
            dataSource={addition}
            columns={columns}
            size="small"
            pagination={false}
            scroll={{ y: 'calc(var(--parser-height) - var(--ui-heading-height, 40px) - 2px)' }}
            rowKey="key"
        />
    );
});

export default DataParser;
