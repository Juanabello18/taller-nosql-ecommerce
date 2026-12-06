import streamlit as st
import joblib
import pandas as pd

# Configuración de página
st.set_page_config(page_title="Predictor de Órdenes E-Commerce", page_icon="📦", layout="centered")

# Cargar modelo y pre-procesamiento
artifact = joblib.load('modelo_taller.joblib')
model = artifact['model']
scaler = artifact['scaler']
encoder_columns = artifact['encoder_columns']
target_column = artifact['target_column']

st.title('📦 Predictor Inteligente del Estado del Pedido')
st.markdown('Ingresa las características de la orden para estimar su estado final y la probabilidad asociada.')

# Generar inputs dinámicos basados en las columnas esperadas
input_data = {}
for col in encoder_columns:
    if col == target_column:
        continue
    val = st.number_input(f'Valor para {col}', value=0.0)
    input_data[col] = val

if st.button('🔍 Predecir Estado y Probabilidades'):
    try:
        df_input = pd.DataFrame([input_data])
        num_cols = list(scaler.feature_names_in_)
        df_input[num_cols] = scaler.transform(df_input[num_cols])

        pred = model.predict(df_input)[0]
        probas = model.predict_proba(df_input)[0]

        st.success(f'✅ **Estado Predicho:** {pred}')

        # Mostrar tabla y gráfico de probabilidades con predict_proba
        df_probas = pd.DataFrame({
            'Estado': model.classes_,
            'Probabilidad (%)': (probas * 100).round(2)
        }).sort_values('Probabilidad (%)', ascending=False)

        st.subheader('Probabilidades por Clase')
        st.dataframe(df_probas, use_container_width=True, hide_index=True)
        st.bar_chart(df_probas.set_index('Estado'))
    except Exception as e:
        st.error(f'Error al predecir: {e}')
