import { useId } from 'react';
import { Alert, Button, Modal, Spin } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { PROD_AXIOS_INSTANCE } from '../../config/Api';
import { PRODMODE, ROUTE_PREFIX } from '../../config/config';

export default function OrganizationViewGate({ orgId, user, onClose, children }) {
    const { item_id } = useParams();
    const id = orgId ?? item_id;
    const opening = useId();
    const client = useQueryClient();
    const check = useQuery({
        queryKey: ['open-organization', user?.id, user?.active_company, id, opening],
        enabled: PRODMODE && !!user?.id && !!id && id !== 'new',
        retry: false,
        staleTime: Infinity,
        gcTime: 0,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        queryFn: async () => {
            try {
                await PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/organizations/${encodeURIComponent(id)}/open`);
                return true;
            } finally {
                client.invalidateQueries({ queryKey: ['personal-org-views', user.id, user.active_company] });
            }
        },
    });

    if (!PRODMODE || id === 'new' || check.isSuccess) return children;
    if (!check.isError) return <Spin aria-label="Загрузка карточки" />;

    const exhausted = check.error.response?.data?.code === 'organization_view_limit';
    const notice = <Alert showIcon type={exhausted ? 'warning' : 'error'}
        message={exhausted ? 'Дневной лимит просмотров карточек организаций исчерпан.' : 'Не удалось открыть карточку организации.'}
        action={exhausted ? undefined : <Button onClick={() => check.refetch()}>Повторить</Button>} />;
    return onClose ? <Modal open onCancel={onClose} footer={null}>{notice}</Modal> : notice;
}
