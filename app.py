import streamlit as st
import joblib
import pandas as pd

# Cargar modelo y pre-procesamiento
artifact = joblib.load('modelo_taller.joblib')
model = artifact['model']
scaler = artifact['scaler']
encoder_columns = artifact['encoder_columns']
target_column = artifact['target_column']

st.title('Predicción del Estado del Pedido')
st.write('Ingresa los valores numéricos (usa 0 o 1 para las variables categóricas codificadas):')

# Generar inputs dinámicos basados en las columnas esperadas (excepto la columna objetivo)
input_data = {}
for col in encoder_columns:
    if col == target_column:
        continue
    val = st.number_input(f'Valor para {col}', value=0.0)
    input_data[col] = val

if st.button('Predecir'):
    try:
        df_input = pd.DataFrame([input_data])
        num_cols = list(scaler.feature_names_in_)
        df_input[num_cols] = scaler.transform(df_input[num_cols])
        pred = model.predict(df_input)
        st.success(f'Predicción del estado: {pred[0]}')
    except Exception as e:
        st.error(f'Error al predecir: {e}')
