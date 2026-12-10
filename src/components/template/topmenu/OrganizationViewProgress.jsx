import { useQuery } from '@tanstack/react-query';
import { PROD_AXIOS_INSTANCE } from '../../../config/Api';
import { PRODMODE, ROUTE_PREFIX } from '../../../config/config';
import '../../../assets/organization-view-progress.css';

const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 2 });

export default function useOrganizationViewProgressItem(user) {
    const { data } = useQuery({
        queryKey: ['personal-org-views', user?.id, user?.active_company],
        enabled: Boolean(PRODMODE && user?.id),
        refetchInterval: 30000,
        retry: false,
        queryFn: async ({ signal }) => {
            const response = await PROD_AXIOS_INSTANCE.get(`${ROUTE_PREFIX}/sales/organization-view-progress`, { signal });
            return response.data;
        },
    });
    if (!data?.tracked || data.limit == null) return null;
    return {
        key: 'organization-view-progress',
        type: 'group',
        label: <span title={`Просмотрено ${data.views} из ${data.limit}`}>
            Карточки за день · {data.limit > 0 ? (
                <span className="sa-org-view-percent" style={{ '--views-fill': `${Math.min(data.views / data.limit, 1) * 100}%` }}>
                    {percent.format(data.views / data.limit)}
                </span>
            ) : 'лимит 0'}
        </span>,
    };
}
