import './App.css';
import { PageThemeContext } from './context/PageThemeContext';

import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {BASE_NAME, BASE_ROUTE, CSRF_TOKEN, PRODMODE, BFF_PORT, HTTP_HOST, ROUTE_PREFIX} from './config/config';
import './assets/theme.css';
import './assets/layout.css';
import './assets/table.css';
import './assets/redefiner.css';
import './assets/sider.css';
import './components/template/topmenu/style/topmenu.css';
import './assets/common-theme.css';
import './assets/common-theme-adoption.css';

import TopMenu from './components/template/topmenu/TopMenu';
import OrgListPage from './modules/ORG_LIST/OrgListPage';
import ProjectListPage from './modules/PROJECT_LIST/ProjectListPage';

import BidListPage from './modules/BID_LIST/BidListPage';
import BidPage from './modules/BID_PAGE/BidPage';
import BidPdfCreator from './modules/BID_PAGE/components/print/BidPdfCreator';
import Price from './modules/PRICE/Price';
import CuratorPage from './modules/CURATOR/CuratorPage';
import CuratorPageMain from './modules/CURATOR/CuratorPage.main.jsx';
import EngineerListPage from './modules/ENGINEER_LIST/EngineerListPage';
import EngineerListPageMain from './modules/ENGINEER_LIST/EngineerListPage.main.jsx';
import EngineerPage from './modules/ENGINEER_PAGE/EngineerPage';
import AntdIconsPage from './modules/DEV/Icons/AntdIconsPage';
import HeroIconsPage24 from './modules/DEV/Icons/HeroIconsPage24';
import CustomIconPage from './modules/DEV/Icons/CustomIconsPage';
import { ChatSocketProvider } from './context/ChatSocketContext';
import { UserDataProvider } from './context/UserDataContext';
import { PROD_AXIOS_INSTANCE } from './config/Api';
import { MS_USER } from './mock/MAINSTATE';
import { ExclamationTriangleIcon } from '@heroicons/react/24/solid';
import { Dropdown } from 'antd';
import OrganizationViewGate from './modules/ORG_LIST/OrganizationViewGate';
import TorgPage from './modules/TORG_PAGE/TorgPage';
import Regtown from './modules/REGTOWN/Regtown';
import AdministrationPage from './modules/ADMINISTRATION/AdministrationPage';
import FilesBuhPage from "./modules/FILES_BUH/FilesBuhPage";

import {ResalesWebSocketProvider} from "./context/ResalesWebSocketContext";
import AlertCustom from "./components/template/Alert/AlertCustom";
import dayjs from "dayjs";
import BidPdfPage from "./modules/BID_PDF_PAGE/BidPdfPage";
import OrgPage from './modules/ORG_PAGE/OrgPage';
import LocalLogger from './modules/EXT/LOCAL_LOGGER/LocalLoggerPage';
import CuratorPageNEW from "./modules/CURATOR/CuratorPage";
import SomaPdfListPage from "./modules/SOMA_PDF_LIST/SomaPdfListPage"

import CalendarPage from './modules/CALENDAR2/CalendarPage';
import ReportsPage from './modules/REPORTS2/ReportsPage';

import BidPdfEditor from './modules/BID_PDF_PAGE/BidPdfEditor';
import HelpPage from './modules/HELP/HelpPage';

import ManagerSubstitutionsPage from './modules/MANAGER_SUBSTITUTIONS/ManagerSubstitutionsPage';

const DEFAULT_PAGE_TITLE = 'Отдел продаж';
const PAGE_THEME_STORAGE_KEY = 'resales-page-theme';

const getInitialPageTheme = () => {
    try {
        return window.localStorage.getItem(PAGE_THEME_STORAGE_KEY) === 'main' ? 'main' : 'classic';
    } catch (error) {
        return 'classic';
    }
};

const PAGE_TITLE_RULES = [
    { path: /^\/manager-substitutions$/, title: 'Замещения менеджеров' },
	{ path: /^\/orgs$/, title: '🏢 Организации' },
	{ path: /^\/projects$/, title: 'Проекты' },
	{ path: /^\/orgs\/[^/]+$/, title: '🏢 Организация' },
	{ path: /^\/torgs\/[^/]+$/, title: '🏢 Организация' },
	{ path: /^\/bids$/, title: '🧾 Заявки' },
	{ path: /^\/bids\/[^/]+$/, title: '🧾 Заявка' },
	{ path: /^\/bidsPDF\/[^/]+(?:\/[^/]+)?$/, title: '📄 КП PDF' },
	{ path: /^\/price$/, title: '💰 Прайс' },
	{ path: /^\/curator(?:_new)?$/, title: '🛡️ Кураторство' },
	{ path: /^\/regtown$/, title: '🗺️ Города и регионы' },
	{ path: /^\/administration$/, title: 'Администрирование' },
	{ path: /^\/engineer$/, title: '🛠️ Инженеры' },
	{ path: /^\/pdflist$/, title: '🛠️ PDF шаблоны' },
	{ path: /^\/files_buh$/, title: '📤 Выгрузка счетов' },
	{ path: /^\/calendar$/, title: '📅 Календарь' },
	{ path: /^\/reports$/, title: '📊 Отчеты' },
	{ path: /^\/loclog$/, title: '📋 Локальные логи' },
	{ path: /^\/dev\/icons\/antdicons$/, title: '🎨 Antd Icons' },
	{ path: /^\/dev\/icons\/heroicons24$/, title: '🎨 Hero Icons' },
	{ path: /^\/dev\/icons\/customicons$/, title: '🎨 Custom Icons' },
];

const PageTitle = () => {
	const location = useLocation();

	useEffect(() => {
		const pathname = location.pathname.replace(/\/+$/, '') || '/';
		const pageTitle = PAGE_TITLE_RULES.find((item) => item.path.test(pathname))?.title;

		document.title = pageTitle ? `${pageTitle} | ${DEFAULT_PAGE_TITLE}` : DEFAULT_PAGE_TITLE;
	}, [location.pathname]);

	return null;
};

export const App = () => {
	const [userdata, setUserdata] = useState({});
	const [pageLoaded, setPageLoaded] = useState(false);
	const [topRole, setTopRole] = useState('');
    const [pageTheme, setPageTheme] = useState(getInitialPageTheme);

    const handlePageThemeChange = (theme) => {
        if (theme === pageTheme) return;
        try {
            window.localStorage.setItem(PAGE_THEME_STORAGE_KEY, theme);
        } catch (error) {
            setPageTheme(theme);
            return;
        }
        window.location.reload();
    };

    useEffect(() => {
        const root = document.documentElement;
        if (pageTheme === 'main') {
            root.setAttribute('data-page-theme', 'main');
        } else {
            root.removeAttribute('data-page-theme');
        }

        try {
            window.localStorage.setItem(PAGE_THEME_STORAGE_KEY, pageTheme);
        } catch (error) {
            // The selected theme still applies for this session when storage is unavailable.
        }
    }, [pageTheme]);

    const [isAlertVisibleKey, setIsAlertVisibleKey] = useState(0);
    const [alertInfo, setAlertInfo] = useState({
        message: '',
        description: '',
        type: 'info', //"success" | "info" | "warning" | "error"
    });

	useEffect(() => {
		//if (PRODMODE) {
			get_userdata();
		// } else {
		// 	setUserdata(MS_USER);
		// 	setTopRole([7, 8, 20].includes(MS_USER.user?.id_departament) ? '/engineer' : '/orgs');
		// 	setPageLoaded(true);
		// }
	}, []);

	useEffect(() => {
		console.log('topRole: ', topRole);
	}, [topRole]);

	useEffect(() => {
		const body = document.body;
		body.classList.remove('theme_1', 'theme_2');

		const activeTheme = (() => {
			const companyId = userdata?.user?.active_company;

			if (companyId === 2) return 'theme_1';
			if (companyId === 3) return 'theme_2';

			return 'theme_1'; // тема по умолчанию
		})();

		// Применяем выбранную тему
		body.classList.add(activeTheme);
	}, [userdata]);

	const get_userdata = async () => {
		try {
			let response = await PROD_AXIOS_INSTANCE.get(`${ROUTE_PREFIX}/usda?_token=` + CSRF_TOKEN);
			setUserdata(response.data);
			setTopRole([7, 8, 20].includes(response?.data?.user?.id_departament) ? '/engineer' : '/orgs');
		} catch (e) {
			console.error(e);
		} finally {
			setPageLoaded(true);
		}
	};

	const devMenu = [
		{
			key: 'devmenu_1',
			label: <NavLink to={'/dev/icons/heroicons24'}>Иконки</NavLink>,
		},

		{
			key: 'devmenu_1',
			label: <NavLink to={'/dev/icons/customicons'}>Сообщить о нарушении</NavLink>,
			danger: true,
		},
	];

	if (!pageLoaded) return null; // можно заменить на спиннер загрузки

    const updateAlert = (alert) => {
        setIsAlertVisibleKey(dayjs().unix());
        setAlertInfo(alert);
    };

	return (
		<PageThemeContext.Provider value={pageTheme}><UserDataProvider>
            <ResalesWebSocketProvider url={!PRODMODE ? `http://localhost:${BFF_PORT}` : `${HTTP_HOST}:${BFF_PORT}`}>
                <ChatSocketProvider url={!PRODMODE ? `http://localhost:${BFF_PORT}` : `${HTTP_HOST}:${BFF_PORT}`}>
                    <BrowserRouter basename={BASE_NAME}>
                        <PageTitle />
                        <div className={'app'}>
                            <TopMenu changed_user_data={() => get_userdata()}
                                     onNewAlert={updateAlert}
                                     pageTheme={pageTheme}
                                     onPageThemeChange={handlePageThemeChange}
                                     userdata={userdata}
                            />
                            <div>
                                <Routes>
                                    <Route path="/manager-substitutions" element={<ManagerSubstitutionsPage userdata={userdata} />} />
                                    <Route path="/" element={<Navigate to={topRole} replace />} />

                                    <Route path={'/help'} element={<HelpPage userdata={userdata} />} />
                                    <Route
                                        path={'/'}
                                        element={<Navigate userdata={userdata} to={topRole} replace />}
                                    />

                                    <Route path={'/orgs'} element={<OrgListPage userdata={userdata} />} />
                                    <Route path="/orgs" element={<OrgListPage userdata={userdata} />} />
                                    <Route
                                        path="/projects"
                                        element={pageTheme === 'main' ? <ProjectListPage userdata={userdata} /> : <Navigate to="/orgs" replace />}
                                    />

                                    <Route
                                        path={'/orgs/:item_id'}
                                        element={<OrganizationViewGate user={userdata?.user}><TorgPage userdata={userdata} /></OrganizationViewGate>}
                                    />
                                    <Route path="/orgs/:item_id" element={<OrganizationViewGate user={userdata?.user}><TorgPage userdata={userdata} /></OrganizationViewGate>} />


                                    <Route
                                        path={'/torgs/:item_id'}
                                        element={<OrganizationViewGate user={userdata?.user}><OrgPage userdata={userdata} /></OrganizationViewGate>}
                                    />


                                    {/* NEW VERSION TEST MAX */}
                                    <Route
                                        path={'/torgs/:item_id'}
                                        element={<OrganizationViewGate user={userdata?.user}><TorgPage userdata={userdata} /></OrganizationViewGate>}
                                    />
                                    <Route path="/torgs/:item_id" element={<OrganizationViewGate user={userdata?.user}><TorgPage userdata={userdata} /></OrganizationViewGate>} />
                                    {/* NEW VERSION TEST MAX */}

                                    <Route
                                        path={'/bids'}
                                        element={<BidListPage userdata={userdata} new_changed_user_data={() => get_userdata()} changed_user_data={setUserdata} />}
                                    />
                                    <Route
                                        path="/bids"
                                        element={<BidListPage userdata={userdata} new_changed_user_data={() => get_userdata()} changed_user_data={setUserdata} />}
                                    />

                                    <Route
                                        path={'/bids/:bidId'}
                                        element={<BidPage userdata={userdata} changed_user_data={setUserdata} />}
                                    />
                                    <Route
                                        path="/bids/:bidId"
                                        element={<BidPage userdata={userdata} changed_user_data={setUserdata} />}
                                    />

                                    <Route
                                        path={'/bidsPDF/:bidId'}
                                        element={<BidPdfPage userdata={userdata} changed_user_data={setUserdata} />}
                                    />
                                    <Route
                                        path="/bidsPDF/:bidId"
                                        element={<BidPdfPage userdata={userdata} changed_user_data={setUserdata} />}
                                    />

                                    <Route path="/engine/pdflist" element={<SomaPdfListPage userdata={userdata} new_changed_user_data={() => get_userdata()} />} />

								{/*<Route*/}
								{/*	path={'/files_buh'}*/}
								{/*	element={<FilesBuhPage userdata={userdata} changed_user_data={setUserdata} />}*/}
								{/*/>*/}

                                    <Route path={'/loclog'} element={<LocalLogger userdata={userdata} />} />
                                    <Route path="/loclog" element={<LocalLogger userdata={userdata} />} />




                                    <Route path={'/price'} element={<Price userdata={userdata} />} />
                                    <Route path="/price" element={<Price userdata={userdata} />} />

                                    <Route
                                        path={'/curator'}
                                        element={pageTheme === 'main' ? <CuratorPageMain userdata={userdata} /> : <CuratorPage userdata={userdata} />}
                                    />

                                    <Route path="/curator_new" element={pageTheme === 'main' ? <CuratorPageMain userdata={userdata} /> : <CuratorPageNEW userdata={userdata} />} />

                                    <Route path={'/regtown'} element={<Regtown userdata={userdata} />} />
                                    <Route path="/regtown" element={<Regtown userdata={userdata} />} />
                                    <Route path="/administration" element={<AdministrationPage userdata={userdata} />} />

                                    <Route
                                        path={'/engine/specs'}
                                        element={pageTheme === 'main' ? <EngineerListPageMain userdata={userdata} /> : <EngineerListPage userdata={userdata} />}
                                    />
                                    <Route path="/engineer" element={pageTheme === 'main' ? <EngineerListPageMain userdata={userdata} /> : <EngineerListPage userdata={userdata} />} />

                                    <Route
                                        path={'/engineer/:bidId'}
                                        element={<EngineerPage userdata={userdata} />}
                                    />
                                    <Route path="/engineer/:bidId" element={<EngineerPage userdata={userdata} />} />

                                    <Route
                                        path={'/dev/icons/antdicons'}
                                        element={<AntdIconsPage userdata={0} />}
                                    />
                                    <Route path="/dev/icons/antdicons" element={<AntdIconsPage userdata={0} />} />

                                    <Route
                                        path={'/dev/icons/heroicons24'}
                                        element={<HeroIconsPage24 userdata={0} />}
                                    />
                                    <Route path="/dev/icons/heroicons24" element={<HeroIconsPage24 userdata={0} />} />

                                    <Route
                                        path={'/dev/icons/customicons'}
                                        element={<CustomIconPage userdata={0} />}
                                    />
                                    <Route path="/dev/icons/customicons" element={<CustomIconPage userdata={0} />} />


                                      <Route
                                        path={'/calendar'}
                                        element={<CalendarPage userdata={userdata} />}
                                    />
                                    <Route path="/calendar" element={<CalendarPage userdata={userdata} />} />

                                    <Route
                                        path={'/reports'}
                                        element={<ReportsPage userdata={userdata} />}
                                    />
                                    <Route path="/reports" element={<ReportsPage userdata={userdata} />} />

                                    <Route path="/bidsPDF/:bidId"           element={<BidPdfPage />} />
                                    <Route path="/bidsPDF/:bidId/:draftId"  element={<BidPdfEditor />} />

                                </Routes>
                                {!PRODMODE && (
                                    <Dropdown menu={{items: devMenu}}>
                                        <div
                                            style={{
                                                position: 'fixed',
                                                bottom: '0px',
                                                color: 'orangered',
                                                opacity: '0.9',
                                            }}
                                            title="DEV MODE"
                                        >
                                            <ExclamationTriangleIcon height={'64px'}/>
                                        </div>
                                    </Dropdown>
                                )}
                            </div>
                            <AlertCustom alertInfo={alertInfo} isAlertVisibleKey={isAlertVisibleKey}/>
                        </div>
                    </BrowserRouter>
                </ChatSocketProvider>
            </ResalesWebSocketProvider>
		</UserDataProvider></PageThemeContext.Provider>
	);
};
