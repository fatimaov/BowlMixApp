import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { useAuth } from "../auth/useAuth";
import {
  initialUserIngredientsState,
  userIngredientsReducer,
} from "./userIngredientsReducer";
import type {
  CreateIngredientPayload,
  RenameIngredientPayload,
  UpdateAvailabilityPayload,
} from "../../types/ingredient";
import type { UserIngredientsAction, UserIngredientsContextValue, UserIngredientsState } from "./userIngredientsTypes";
import {
  createIngredient as createIngredientRequest,
  deleteIngredient as deleteIngredientRequest,
  getIngredients,
  getSelectorOptions,
  renameIngredient as renameIngredientRequest,
  searchIngredients as searchIngredientsRequest,
  updateAvailability as updateAvailabilityRequest,
} from "../../services/userIngredientsService";

export const UserIngredientsContext = createContext<
  UserIngredientsContextValue | undefined
>(undefined);

type UserIngredientsProviderProps = {
  children: ReactNode;
};

type SessionState = { token: string | null; state: UserIngredientsState };
type SessionAction = { token: string | null; action: UserIngredientsAction };

function sessionReducer(store: SessionState, { token, action }: SessionAction): SessionState {
  const state = store.token === token ? store.state : initialUserIngredientsState;
  return { token, state: userIngredientsReducer(state, action) };
}

export function UserIngredientsProvider({
  children,
}: UserIngredientsProviderProps) {
  const {
    token,
    isAuthenticated,
    isLoading: isAuthLoading,
  } = useAuth();
  const currentToken = useRef(token);
  currentToken.current = token;
  const [store, dispatchSession] = useReducer(sessionReducer, {
    token: null, state: initialUserIngredientsState,
  });
  // Hide the previous session immediately, even before the loading effect runs.
  const state = store.token === token ? store.state : initialUserIngredientsState;
  const dispatch = useCallback((action: UserIngredientsAction) => {
    if (currentToken.current === token) dispatchSession({ token, action });
  }, [token]);

  const loadIngredients = useCallback(async () => {
    if (!token) {
      dispatch({
        type: "INGREDIENTS_ERROR",
        payload: "Authentication is required.",
      });
      return;
    }

    dispatch({ type: "INGREDIENTS_LOADING" });

    try {
      const ingredients = await getIngredients(token);
      dispatch({ type: "INGREDIENTS_SUCCESS", payload: ingredients });
    } catch (error) {
      dispatch({
        type: "INGREDIENTS_ERROR",
        payload:
          error instanceof Error
            ? error.message
            : "Unable to load ingredients.",
      });
    }
  }, [token, dispatch]);

  const searchIngredients = useCallback(
    async (query: string) => {
      const normalizedQuery = query.trim();

      if (normalizedQuery.length < 3) {
        dispatch({ type: "CLEAR_SEARCH" });
        return;
      }

      if (!token) {
        dispatch({
          type: "INGREDIENTS_ERROR",
          payload: "Authentication is required.",
        });
        return;
      }

      dispatch({ type: "SEARCH_START", payload: normalizedQuery });

      try {
        const ingredients = await searchIngredientsRequest(token, normalizedQuery);
        dispatch({ type: "SEARCH_SUCCESS", payload: ingredients });
      } catch (error) {
        dispatch({
          type: "INGREDIENTS_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Unable to search ingredients.",
        });
      }
    },
    [token, dispatch],
  );

  const clearSearch = useCallback(() => {
    dispatch({ type: "CLEAR_SEARCH" });
  }, [dispatch]);

  const clearError = useCallback(() => {
    dispatch({ type: "CLEAR_INGREDIENT_ERROR" });
  }, [dispatch]);

  const loadSelectorOptions = useCallback(
    async (categoryId: number, searchQuery = "") => {
      if (!token) {
        dispatch({
          type: "INGREDIENTS_ERROR",
          payload: "Authentication is required.",
        });
        return;
      }

      dispatch({
        type: "SELECTOR_OPTIONS_LOADING",
        payload: { categoryId, searchQuery },
      });

      try {
        const ingredients = await getSelectorOptions(
          token,
          categoryId,
          searchQuery.trim(),
        );
        dispatch({
          type: "SELECTOR_OPTIONS_SUCCESS",
          payload: { categoryId, searchQuery: searchQuery.trim(), ingredients },
        });
      } catch (error) {
        dispatch({
          type: "INGREDIENTS_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Unable to load selector options.",
        });
      }
    },
    [token, dispatch],
  );

  const clearSelectorOptions = useCallback(() => {
    dispatch({ type: "CLEAR_SELECTOR_OPTIONS" });
  }, [dispatch]);

  const createIngredient = useCallback(
    async (payload: CreateIngredientPayload) => {
      if (!token) {
        dispatch({ type: "MUTATION_ERROR", payload: "Authentication is required." });
        return false;
      }

      dispatch({ type: "MUTATION_START" });

      try {
        const ingredient = await createIngredientRequest(token, payload);
        dispatch({ type: "CREATE_INGREDIENT_SUCCESS", payload: ingredient });
        return true;
      } catch (error) {
        dispatch({
          type: "MUTATION_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Unable to create ingredient.",
        });
        return false;
      }
    },
    [token, dispatch],
  );

  const renameIngredient = useCallback(
    async (ingredientId: number, payload: RenameIngredientPayload) => {
      if (!token) {
        dispatch({ type: "MUTATION_ERROR", payload: "Authentication is required." });
        return false;
      }

      dispatch({ type: "MUTATION_START" });

      try {
        const ingredient = await renameIngredientRequest(
          token,
          ingredientId,
          payload,
        );
        dispatch({ type: "RENAME_INGREDIENT_SUCCESS", payload: ingredient });
        return true;
      } catch (error) {
        dispatch({
          type: "MUTATION_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Unable to rename ingredient.",
        });
        return false;
      }
    },
    [token, dispatch],
  );

  const updateAvailability = useCallback(
    async (ingredientId: number, payload: UpdateAvailabilityPayload) => {
      if (!token) {
        dispatch({ type: "MUTATION_ERROR", payload: "Authentication is required." });
        return false;
      }

      dispatch({ type: "MUTATION_START" });

      try {
        const availability = await updateAvailabilityRequest(
          token,
          ingredientId,
          payload,
        );
        dispatch({ type: "UPDATE_AVAILABILITY_SUCCESS", payload: availability });
        return true;
      } catch (error) {
        dispatch({
          type: "MUTATION_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Unable to update ingredient availability.",
        });
        return false;
      }
    },
    [token, dispatch],
  );

  const deleteIngredient = useCallback(
    async (ingredientId: number) => {
      if (!token) {
        dispatch({ type: "MUTATION_ERROR", payload: "Authentication is required." });
        return null;
      }

      dispatch({ type: "MUTATION_START" });

      try {
        const message = await deleteIngredientRequest(token, ingredientId);
        dispatch({ type: "DELETE_INGREDIENT_SUCCESS", payload: ingredientId });
        return message;
      } catch (error) {
        dispatch({
          type: "MUTATION_ERROR",
          payload:
            error instanceof Error
              ? error.message
              : "Unable to delete ingredient.",
        });
        return null;
      }
    },
    [token, dispatch],
  );

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated && token) {
      void loadIngredients();
    } else if (!isAuthLoading && !token) {
      dispatch({ type: "RESET" });
    }
  }, [isAuthLoading, isAuthenticated, token, loadIngredients, dispatch]);

  const value = useMemo<UserIngredientsContextValue>(
    () => ({
      ...state,
      loadIngredients,
      searchIngredients,
      clearSearch,
      clearError,
      loadSelectorOptions,
      clearSelectorOptions,
      createIngredient,
      renameIngredient,
      updateAvailability,
      deleteIngredient,
    }),
    [
      state,
      loadIngredients,
      searchIngredients,
      clearSearch,
      clearError,
      loadSelectorOptions,
      clearSelectorOptions,
      createIngredient,
      renameIngredient,
      updateAvailability,
      deleteIngredient,
    ],
  );

  return (
    <UserIngredientsContext.Provider value={value}>
      {children}
    </UserIngredientsContext.Provider>
  );
}
