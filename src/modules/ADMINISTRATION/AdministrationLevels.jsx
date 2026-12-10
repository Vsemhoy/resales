import { useState } from 'react';
import { Alert, Button, Form, InputNumber, Skeleton } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PROD_AXIOS_INSTANCE } from '../../config/Api';
import { ROUTE_PREFIX } from '../../config/config';

const endpoint = `${ROUTE_PREFIX}/sales-administration/levels`;
const maxCount = 2147483647;

export default function AdministrationLevels({ open, levels, userId, companyId, onSaved }) {
    const [draft, setDraft] = useState({});
    const queryKey = ['sales-administration-levels', userId, companyId];
    const queryClient = useQueryClient();
    const settings = useQuery({
        queryKey,
        enabled: open,
        retry: false,
        queryFn: async ({ signal }) => {
            const response = await PROD_AXIOS_INSTANCE.get(endpoint, {
                signal,
                params: { company_id: companyId },
            });
            return response.data.data;
        },
    });
    const save = useMutation({
        mutationFn: (limits) =>
            PROD_AXIOS_INSTANCE.patch(endpoint, { company_id: companyId, limits }),
        onMutate: () => queryClient.cancelQueries({ queryKey }),
        onSuccess: (_, limits) => {
            queryClient.setQueryData(queryKey, (previous) => ({ ...previous, ...limits }));
            setDraft({});
            return onSaved();
        },
    });

    const changes = Object.fromEntries(Object.entries(draft).filter(
        ([level, count]) => count !== settings.data?.[level],
    ));
    const hasChanges = Object.keys(changes).length > 0;
    const invalid = Object.values(changes).some((count) =>
        count !== null && (!Number.isInteger(count) || count < 0 || count > maxCount),
    );
    const forbidden = settings.error?.response?.status === 403 || save.error?.response?.status === 403;
    const loadingSettings = open && !settings.data && (settings.isPending || settings.isFetching);

    return (
        <aside id="sales-administration-levels" className="sa-administration-levels sa-org-sidebar-filters"
            aria-labelledby="sales-administration-levels-heading" hidden={!open}>
            <h2 id="sales-administration-levels-heading" className="sa-org-sidebar-heading">Уровни</h2>
            <div className="sa-administration-levels-body" aria-busy={loadingSettings}>
                {forbidden ? <Alert type="error" message="Нет доступа к настройкам уровней" /> : (
                    <>
                        {settings.isError && !loadingSettings && <Alert type="error" message="Не удалось загрузить настройки уровней"
                            action={<Button size="small" onClick={() => settings.refetch()}>Повторить</Button>} />}
                        {(loadingSettings || settings.data) && (
                            <Form layout="vertical" disabled={loadingSettings || save.isPending}
                                onFinish={() => {
                                    if (settings.data && hasChanges && !invalid && !save.isPending) save.mutate(changes);
                                }}>
                                <p>Карточек организаций в день</p>
                                {levels.map(({ value, label }) => (
                                    <Form.Item key={value} label={label}
                                        htmlFor={loadingSettings ? undefined : `sales-level-count-${value}`}>
                                        {loadingSettings ? <Skeleton.Input active block /> : (
                                            <InputNumber id={`sales-level-count-${value}`}
                                                min={0} max={maxCount} step={1} placeholder="Не задано"
                                                value={Object.hasOwn(draft, value) ? draft[value] : settings.data[value]}
                                                onChange={(count) => {
                                                    save.reset();
                                                    setDraft((previous) => ({ ...previous, [value]: count }));
                                                }} />
                                        )}
                                    </Form.Item>
                                ))}
                                <Button type="primary" htmlType="submit" loading={save.isPending}
                                    disabled={!hasChanges || invalid}>
                                    Сохранить
                                </Button>
                                {invalid && <Alert type="error" message="Введите целое число от 0 до 2 147 483 647" />}
                                {save.isError && <Alert type="error" message="Не удалось сохранить настройки уровней" />}
                                {save.isSuccess && <p role="status">Настройки сохранены</p>}
                            </Form>
                        )}
                    </>
                )}
            </div>
        </aside>
    );
}
