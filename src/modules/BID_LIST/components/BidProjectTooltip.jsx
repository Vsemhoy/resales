import {ProjectOutlined} from '@ant-design/icons';
import {useQuery} from '@tanstack/react-query';
import {Tooltip} from 'antd';
import {getProjectInfo} from '../../BID_PAGE/api/bids.api';

const ProjectDetails = ({projectId}) => {
	const {data: project, isPending, isError} = useQuery({
		queryKey: ['bid-project', projectId],
		queryFn: async () => (await getProjectInfo(projectId)).content?.project ?? null,
		staleTime: 60_000,
		retry: false,
	});

	if (isPending) return 'Загрузка проекта…';
	if (isError || !project) return 'Не удалось загрузить данные проекта';

	return (
		<div style={{overflowWrap: 'anywhere'}}>
			<strong>{project.name || `Проект №${projectId}`}</strong>
			{project.address && <div>{project.address}</div>}
			{project.customer && <div>Заказчик: {project.customer}</div>}
			{project.stage && <div>Этап: {project.stage}</div>}
		</div>
	);
};

const BidProjectTooltip = ({projectId}) => (
	<Tooltip
		title={<ProjectDetails projectId={projectId} />}
		trigger={['hover', 'focus']}
		destroyOnHidden
	>
		<ProjectOutlined aria-label="Связанный проект" tabIndex={0} />
	</Tooltip>
);

export default BidProjectTooltip;
