# Data Handling
import pandas as pd
import numpy as np
pd.options.display.max_rows = 100 #handy for showing truncated results

# Visualization
from matplotlib import pyplot
import matplotlib.pyplot as plt
import seaborn as sns
from pylab import rcParams

# Stats and Machine Learning Toolds
import statsmodels.api as sm
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import KFold
from sklearn.model_selection import cross_val_score
from sklearn.model_selection import GridSearchCV
from sklearn.metrics import classification_report
from sklearn.metrics import confusion_matrix
from sklearn.metrics import accuracy_score
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.naive_bayes import GaussianNB
from sklearn.svm import SVC
from sklearn.ensemble import AdaBoostClassifier
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.ensemble import ExtraTreesClassifier
from xgboost import XGBClassifier
from sklearn import metrics
from sklearn.metrics import classification_report
from sklearn.metrics import confusion_matrix
from sklearn.metrics import accuracy_score
from sklearn.preprocessing import LabelEncoder

# XAI (eXplainable Packages)
import shap
import lime
import lime.lime_tabular

# System
import tqdm
from tqdm import tqdm

# Let's use just these features to try to predict a couple's matching
data = pd.read_csv('Part 1 - Speed Dating Data.csv')
print("Data Shape:", data.shape)
data.head()

# Some columns are "categorical"
# e.g., Woman's Race, Man's Race

cat_list = [2,3]
for i in cat_list:
    enc = LabelEncoder()
    label_encoder = enc.fit(data.iloc[:,i])
    integer_classes = label_encoder.transform(label_encoder.classes_)
    t = label_encoder.transform(data.iloc[:,i])
    data.iloc[:,i] = t

le_name_mapping = dict(zip(enc.classes_, enc.transform(enc.classes_)))
print(le_name_mapping)
data.head()

# Note: data is often very messy
# Lots of work in data science is just cleaning/processing data
# I've done the processing work ahead of time to save time

# Let's check the distribution of variables
params = {'axes.titlesize':'11',
          'xtick.labelsize':'8',
          'ytick.labelsize':'8'}
plt.rcParams.update(params)
data.hist(bins=10, figsize=(12,11), layout=(5,5))
plt.subplots_adjust(left=None, bottom=None, right=None, top=None, wspace=0.4, hspace=0.5)
plt.show()

# Let's check the correlation among variables

XY = data.copy()
header_name = list(XY)
# sns.set(font_scale=0.8)
X_float = pd.DataFrame(XY.astype(float))
corr_df = X_float.corr(method='pearson')

mask = np.zeros_like(corr_df)
mask[np.triu_indices_from(mask)] = True

#rcParams['figure.figsize'] = 12, 10
sns.heatmap(corr_df.round(2), cmap='RdYlGn_r', vmax=1.0, vmin=-1.0 , mask = mask, linewidths=2.5, xticklabels=header_name, yticklabels=header_name, annot=True)
plt.yticks(rotation=0)
plt.xticks(rotation=90)
plt.show()

data.True_Match.value_counts()

# Building a basic logistic regression classifier
# using features to predict Match or Not
X = data.drop(['True_Match'], axis=1)
Y = data.True_Match

from sklearn.linear_model import LogisticRegression

match_logit = LogisticRegression(max_iter=1000)
match_logit.fit(X, Y)

logit_predictions = pd.DataFrame({
    "prediction": match_logit.predict(X),
    "ground_truth": Y
})

logit_predictions['correct'] = (logit_predictions.prediction == logit_predictions.ground_truth)
logit_predictions.head(n=10)

logit_predictions.astype(int).head()

# Evaluate overall accuracy:
logit_accuracy = logit_predictions.correct.mean()
print("Logistic regression accuracy: {:.2f}%".format(logit_accuracy * 100))

# Logistic regression
from sklearn.linear_model import LogisticRegression

match_logit = LogisticRegression(max_iter=1000)
match_logit.fit(X, Y)
round((match_logit.predict(X) == Y).mean() * 100, 2)

# Decision Tree
from sklearn.tree import DecisionTreeClassifier

match_dt = DecisionTreeClassifier(max_depth=15, min_samples_leaf=5)
match_dt.fit(X, Y)
round((match_dt.predict(X) == Y).mean() * 100, 2)

# Random forest
from sklearn.ensemble import RandomForestClassifier

match_rf = RandomForestClassifier(n_estimators=100, max_depth=20, min_samples_leaf=5)
match_rf.fit(X,Y)
round((match_rf.predict(X)==Y).mean()*100, 2)

X = data.iloc[:,:-1]
y = data.iloc[:,-1]

# Test options and evaluation metric
num_folds = 5
scoring = 'accuracy'

# Spot-Check Algorithms
models = []
models.append(('Logistic Regression', LogisticRegression(max_iter=1000)))
models.append(('Decision Tree', DecisionTreeClassifier(max_depth=15, min_samples_leaf=5)))
models.append(('K Nearest Neighbor', KNeighborsClassifier()))
models.append(('Naive Bayesian', GaussianNB()))
models.append(('SVM', SVC()))
models.append(('Random Forest', RandomForestClassifier(n_estimators=100, max_depth=20, min_samples_leaf=5)))

results = []
names = []
for name, model in models:
    kfold = KFold(n_splits=num_folds, random_state=False, shuffle=True)
    cv_results = cross_val_score(model, X, y, cv=kfold, scoring=scoring)
    results.append(cv_results)
    names.append(name)
    msg = "%s: %f (%f)" % (name, cv_results.mean(), cv_results.std())
    print(msg)

# Compare Algorithms
# rcParams['figure.figsize'] = 12, 8
fig = pyplot.figure()
fig.suptitle('Algorithm Comparison')
ax = fig.add_subplot(111)
pyplot.boxplot(results)
ax.set_xticklabels(names)
pyplot.show()

# Training ML model
seed=1
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=seed)
model = XGBClassifier()
model.fit(X_train, y_train)
y_pred = model.predict(X_test)
predictions = [round(value) for value in y_pred]
accuracy = accuracy_score(y_test, predictions)
report = classification_report(y_test, predictions)
con = confusion_matrix(y_test, predictions)
print(accuracy)
print(con)
print(report)

XX = X.copy()
YY = y.copy()
categorical_features = np.argwhere(np.array([len(set(XX.values[:,t])) for t in range(XX.values.shape[1])]) <= 10).flatten()
categorical_names = {}
for feature in categorical_features:
    le = LabelEncoder()
    le.fit(XX.values[:, feature])
    XX.values[:, feature] = le.transform(XX.values[:, feature])
    categorical_names[feature] = le.classes_

explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(XX)
shap_prob = 1/(1+np.exp(-shap_values))

xl = XX.values
yl = YY.values
model_L = XGBClassifier()
model_L.fit(xl,yl)

categorical_features = np.argwhere(np.array([len(set(xl[:,t])) for t in range(xl.shape[1])]) <= 10).flatten()

categorical_names = {}
for feature in categorical_features:
    le = LabelEncoder()
    le.fit(xl[:, feature])
    xl[:, feature] = le.transform(xl[:, feature])
    categorical_names[feature] = le.classes_

def show(i):
    lr = pd.DataFrame(exp.as_list())
    lr.columns = ['Condition', 'Impact']
    lr.Impact = lr.Impact.astype(float)
    lr = lr.sort_values(by=['Impact'], ascending=True)
    lr['positive'] = lr['Impact'] > 0
    lr_pos = lr.loc[lr['positive'] == True].sort_values(by=['Impact'], ascending=False)
    lr_pos = lr_pos[:n]
    lr_neg = lr.loc[lr['positive'] == False].sort_values(by=['Impact'], ascending=True)
    lr_neg = lr_neg[:n]
    lr_pos_neg = pd.concat([lr_pos, lr_neg], axis = 0, ignore_index=True)
    lr_pos_neg = lr_pos_neg.sort_values(by=['Impact'], ascending=True)
    return(lr_pos_neg.plot.barh(x='Condition', y='Impact', color=lr_pos_neg.positive.map({True: '#ff9999', False: '#9999ff'}), figsize=(9,6), fontsize = 14, legend = False))

def lime_data(i):
    lr = pd.DataFrame(exp.as_list())
    lr.columns = ['Condition', 'Impact']
    lr.Impact = lr.Impact.astype(float)
    lr = lr.sort_values(by=['Impact'], ascending=True)
    lr['positive'] = lr['Impact'] > 0
    lr_pos = lr.loc[lr['positive'] == True].sort_values(by=['Impact'], ascending=False)
    lr_pos = lr_pos[:n]
    lr_neg = lr.loc[lr['positive'] == False].sort_values(by=['Impact'], ascending=True)
    lr_neg = lr_neg[:n]
    lr_pos_neg = pd.concat([lr_pos, lr_neg], axis = 0, ignore_index=True)
    lr_pos_neg = lr_pos_neg.sort_values(by=['Impact'], ascending=False)
    return lr_pos_neg[['Condition', 'Impact']]

    i = 254 # Couple Number
n = 4 # number of features to show

cl = {2: np.array(['Censored for Fair AI', 'Censored for Fair AI','Censored for Fair AI','Censored for Fair AI','Censored for Fair AI']),
      3: np.array(['Censored for Fair AI','Censored for Fair AI','Censored for Fair AI','Censored for Fair AI','Censored for Fair AI']), 4: np.array(['No', 'Yes'])}
explainer = lime.lime_tabular.LimeTabularExplainer(xl, feature_names=list(XX), class_names=['Not Match','Match'], categorical_features=[2,3,4], categorical_names = cl,verbose=True, mode='classification')
exp = explainer.explain_instance(xl[i], model_L.predict_proba, num_features = 17)

print(pd.DataFrame(XX.iloc[i,:])), show(i)
