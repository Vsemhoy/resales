import {CSRF_TOKEN, ROUTE_PREFIX} from "../../../config/config";
import {PROD_AXIOS_INSTANCE} from "../../../config/Api";

export const getBidRopHistory = (bidId, { page = 1, per_page = 20 }, signal) =>
    PROD_AXIOS_INSTANCE.get(`${ROUTE_PREFIX}/sales/bids/${bidId}/rop-history`, {
        params: { page, per_page },
        signal,
    }).then(r => r.data);

export const getBidInfo = (bidId) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/v2/offers/${bidId}`, {
        _token: CSRF_TOKEN
    }).then(r => r.data.content);

export const updateBid = (bidId, data) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/updatebid/${bidId}`, {
        data,
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const calcModels = (bidInfo, bidModels) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/calcmodelsO1`, {
        data: { bid_info: bidInfo, bid_models: bidModels },
        _token: CSRF_TOKEN
    }).then(r => r.data.content);

export const getBidSelects = (params) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/v2/bidselects`, {
        data: params,
        _token: CSRF_TOKEN
    }).then(r => r.data.selects);

export const getBidListFilters = (signal) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/filterlist`, {
        _token: CSRF_TOKEN,
    }, {signal}).then(r => r.data.content);

export const getCurrencySelects = (params) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/currency/getcurrency`, {
        data: params,
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const getModels = (params) =>
    PROD_AXIOS_INSTANCE.get(`${ROUTE_PREFIX}/sales/getmodels`, {
        data: params,
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const getWordFile = (params) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/makedoc`, {
        data: params,
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const getNewBid = (params) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/data/makebid`, {
        data: params,
        _token: CSRF_TOKEN
    }).then(r => r.data.item_id);

export const changePlace = (bidId, params) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/data/changebidstage`, {
        bid_id: bidId,
        data: params,
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const toSent1C = (bidId) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/send1c/${bidId}`, {
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const syncBidToWms = (bidId) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/bids/${bidId}/wms-sync`, {
        _token: CSRF_TOKEN
    }).then(r => r.data);

export const getProjectInfo = (bidProject, signal) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/v2/offers/project/${bidProject}`, {
        _token: CSRF_TOKEN
    }, {signal}).then(r => r.data);

export const getOrgProjects = (orgId, params = {}) =>
    PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/v2/orglist/${orgId}/p`, {
        data: {
            page: 1,
            limit: 10000,
            ...params,
        },
        _token: CSRF_TOKEN,
    }).then(r => r.data);
