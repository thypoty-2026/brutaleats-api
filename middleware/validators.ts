// Request validation with express-validator.
// Each export is a list of ValidationChains, ending with the middleware that sends the 400 response.
// Controllers read the checked and converted input with validatedBody() and validatedQuery().
import { body, param, query, matchedData, validationResult } from "express-validator";
import type { Location, ValidationChain } from "express-validator";
import type { Request, RequestHandler } from "express";

// Every list endpoint gets these from the query validators
export interface ListQuery {
    sort: string;
    page: number;
    limit: number;
}

const CATEGORIES = ['khmer', 'chinese', 'fast-food', 'drinks', 'other'];
const VEHICLES = ['motorbike', 'tuktuk', 'car'];
const ORDER_STATUSES = ['pending', 'preparing', 'delivered', 'cancelled'];
const RESTAURANT_SORT = ['name', '-name', 'rating', '-rating', 'createdAt', '-createdAt'];
const MENU_ITEM_SORT = ['name', '-name', 'price', '-price', 'createdAt', '-createdAt'];
const DRIVER_SORT = ['name', '-name', 'createdAt', '-createdAt'];
const ORDER_SORT = ['total', '-total', 'createdAt', '-createdAt'];
const REVIEW_SORT = ['rating', '-rating', 'createdAt', '-createdAt'];

// Stop at the first error and answer with the standard error shape
const validate: RequestHandler = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        res.status(400).json({ success: false, error: errors.array()[0].msg });
        return;
    }

    next();
};

// Only the fields listed in the chains are returned, so extra input is ignored.
// includeOptionals keeps a null that the client sent, for example to clear a comment.
const validatedData = <T>(req: Request, location: Location): T => {
    const data = matchedData(req, { locations: [location], includeOptionals: true });
    return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) as T;
};

export const validatedBody = <T>(req: Request) => validatedData<T>(req, 'body');
export const validatedQuery = <T>(req: Request) => validatedData<T>(req, 'query');

// Rules used by more than one endpoint.
// isString() comes first so that repeated query values (?sort=a&sort=b) are rejected.
const booleanQuery = (field: string) =>
    query(field, `${field} must be either "true" or "false".`)
        .optional()
        .isString().bail()
        .isIn(['true', 'false'])
        .toBoolean(true);

const choiceQuery = (field: string, choices: readonly string[], message: string) =>
    query(field, message)
        .optional()
        .isString().bail()
        .isIn(choices);

// Returns two chains: check the sort option, then fill in the default (newest first)
const sortQuery = (choices: readonly string[]) => [
    choiceQuery('sort', choices, `Invalid sort option. Valid sort options are: ${choices.join(', ')}`),
    query('sort').default('-createdAt'),
];

// Never an error: a missing or bad value falls back to the default
const paginationQuery = () => [
    query('page').customSanitizer((value) => Math.max(1, parseInt(value, 10) || 1)),
    query('limit').customSanitizer((value) => Math.max(1, Math.min(100, parseInt(value, 10) || 10))),
];

const idParam = (message: string) => param('id', message).isMongoId();

// Without the isArray() check, a list such as [true] would pass
const booleanBody = (field: string) =>
    body(field, `${field} must be either true or false.`)
        .optional()
        .not().isArray().bail()
        .isBoolean()
        .toBoolean(true);

// Restaurant body, used by both create (POST) and replace (PUT)
const restaurantBody = [
    body('name', 'name is required and must be at least 2 characters.')
        .isString().bail()
        .trim()
        .isLength({ min: 2 }),
    body('category', `Invalid category. Valid categories are: ${CATEGORIES.join(', ')}`)
        .isString().bail()
        .isIn(CATEGORIES),
    body('address', 'address is required.')
        .isString().bail()
        .trim()
        .notEmpty(),
    body('phone', 'phone must be a string.')
        .optional({ values: 'null' })
        .isString(),
    booleanBody('isOpen'),
];

// Restaurants
export const validateGetRestaurants = [
    query('search', 'search must be text.')
        .optional()
        .isString().bail()
        .trim(),
    choiceQuery('category', CATEGORIES, `Invalid category. Valid categories are: ${CATEGORIES.join(', ')}`),
    booleanQuery('isOpen'),
    ...sortQuery(RESTAURANT_SORT),
    ...paginationQuery(),
    validate,
];

export const validateRestaurantId = [idParam('Invalid restaurant id.'), validate];

export const validateCreateRestaurant = [...restaurantBody, validate];

export const validateUpdateRestaurant = [idParam('Invalid restaurant id.'), ...restaurantBody, validate];

// Menu items
export const validateGetMenuItems = [
    query('restaurant', 'Invalid restaurant id.')
        .optional()
        .isString().bail()
        .isMongoId(),
    booleanQuery('isAvailable'),
    ...sortQuery(MENU_ITEM_SORT),
    ...paginationQuery(),
    validate,
];

// PATCH uses the same rules as POST, but every field is optional
const menuItemBody = ({ partial }: { partial: boolean }) => {
    const required = (chain: ValidationChain) => (partial ? chain.optional() : chain);

    return [
        required(body('name', 'name is required.'))
            .isString().bail()
            .trim()
            .notEmpty(),
        required(body('price', 'price must be a number, 0.5 or more.'))
            .custom((value) => typeof value === 'number' && value >= 0.5),
        body('description', 'description must be a string.')
            .optional({ values: 'null' })
            .isString(),
        booleanBody('isAvailable'),
    ];
};

export const validateMenuItemId = [idParam('Invalid menu item id.'), validate];

export const validateCreateMenuItem = [
    body('restaurant', 'Invalid restaurant id.')
        .isString().bail()
        .isMongoId(),
    ...menuItemBody({ partial: false }),
    validate,
];

export const validateUpdateMenuItem = [idParam('Invalid menu item id.'), ...menuItemBody({ partial: true }), validate];

// Drivers
export const validateGetDrivers = [
    booleanQuery('isAvailable'),
    choiceQuery('vehicle', VEHICLES, `Invalid vehicle. Valid vehicles are: ${VEHICLES.join(', ')}`),
    ...sortQuery(DRIVER_SORT),
    ...paginationQuery(),
    validate,
];

// Driver body. PATCH uses the same rules as POST, but every field is optional
const driverBody = ({ partial }: { partial: boolean }) => {
    const required = (chain: ValidationChain) => (partial ? chain.optional() : chain);

    return [
        required(body('name', 'name is required.'))
            .isString().bail()
            .trim()
            .notEmpty(),
        required(body('phone', 'phone is required.'))
            .isString().bail()
            .trim()
            .notEmpty(),
        required(body('vehicle', `Invalid vehicle. Valid vehicles are: ${VEHICLES.join(', ')}`))
            .isString().bail()
            .isIn(VEHICLES),
        booleanBody('isAvailable'),
    ];
};

export const validateDriverId = [idParam('Invalid driver id.'), validate];

export const validateCreateDriver = [...driverBody({ partial: false }), validate];

export const validateUpdateDriver = [idParam('Invalid driver id.'), ...driverBody({ partial: true }), validate];

export const validateAssignDriver = [
    idParam('Invalid order id.'),
    body('driver', 'Invalid driver id.')
        .isString().bail()
        .isMongoId(),
    validate,
];

// Orders
const statusMessage = `Invalid status. Valid statuses are: ${ORDER_STATUSES.join(', ')}`;

export const validateGetOrders = [
    choiceQuery('status', ORDER_STATUSES, statusMessage),
    ...sortQuery(ORDER_SORT),
    ...paginationQuery(),
    validate,
];

export const validateOrderId = [idParam('Invalid order id.'), validate];

export const validateCreateOrder = [
    body('customerName', 'customerName is required.')
        .isString().bail()
        .trim()
        .notEmpty(),
    body('customerPhone', 'customerPhone is required.')
        .isString().bail()
        .trim()
        .notEmpty(),
    body('restaurant', 'Invalid restaurant id.')
        .isString().bail()
        .isMongoId(),
    body('items', 'items must be a list with at least one item.')
        .isArray({ min: 1 }),
    body('items.*.menuItem', 'Invalid menu item id.')
        .isString().bail()
        .isMongoId(),
    body('items.*.quantity', 'quantity must be a whole number, 1 or more.')
        .custom((value) => Number.isInteger(value) && value >= 1),
    validate,
];

export const validateUpdateOrderStatus = [
    idParam('Invalid order id.'),
    body('status', statusMessage)
        .isString().bail()
        .isIn(ORDER_STATUSES),
    validate,
];

// Reviews
// PATCH uses the same rules as POST, but every field is optional
const reviewBody = ({ partial }: { partial: boolean }) => {
    const required = (chain: ValidationChain) => (partial ? chain.optional() : chain);

    return [
        required(body('customerName', 'customerName is required.'))
            .isString().bail()
            .trim()
            .notEmpty(),
        required(body('rating', 'rating must be a number from 0 to 5.'))
            .custom((value) => typeof value === 'number' && value >= 0 && value <= 5),
        body('comment', 'comment must be text of 500 characters or less.')
            .optional({ values: 'null' })
            .isString().bail()
            .isLength({ max: 500 }),
    ];
};

export const validateGetReviews = [
    idParam('Invalid restaurant id.'),
    ...sortQuery(REVIEW_SORT),
    ...paginationQuery(),
    validate,
];

export const validateReviewId = [idParam('Invalid review id.'), validate];

export const validateCreateReview = [idParam('Invalid restaurant id.'), ...reviewBody({ partial: false }), validate];

export const validateUpdateReview = [idParam('Invalid review id.'), ...reviewBody({ partial: true }), validate];
